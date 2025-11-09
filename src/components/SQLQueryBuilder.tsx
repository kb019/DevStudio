import { useState, useEffect, useCallback } from "react";
import {
  Database,
  RefreshCw,
  Play,
  Download,
  Table as TableIcon,
  Link2,
} from "lucide-react";
import {
  ReactFlow,
  Background,
  Controls,
  Node,
  Edge,
  useNodesState,
  useEdgesState,
  addEdge,
  Connection,
  Panel,
} from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import { useSettingsStore } from "../stores/settingsStore";
import {
  detectDatabases,
  type DatabaseSchema,
  type Table,
} from "../services/databaseDetection";

// Custom Table Node Component
function TableNode({ data }: { data: any }) {
  return (
    <div className="bg-white border-2 border-blue-300 rounded-lg shadow-lg min-w-[200px]">
      <div className="bg-blue-500 text-white px-3 py-2 rounded-t-lg flex items-center gap-2">
        <TableIcon className="w-4 h-4" />
        <span className="font-semibold">{data.label}</span>
      </div>
      <div className="p-2">
        {data.columns?.map((col: any, i: number) => (
          <div
            key={i}
            className={`text-xs py-1 px-2 rounded mb-1 ${
              col.isPrimaryKey
                ? "bg-yellow-100 text-yellow-900 font-semibold"
                : col.isForeignKey
                ? "bg-green-100 text-green-900"
                : "bg-gray-50 text-gray-700"
            }`}
          >
            <div className="flex items-center justify-between">
              <span>
                {col.isPrimaryKey && "🔑 "}
                {col.isForeignKey && "🔗 "}
                {col.name}
              </span>
              <span className="text-gray-500 ml-2">{col.type}</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

const nodeTypes = {
  tableNode: TableNode,
};

export default function SQLQueryBuilder() {
  const { repoPath } = useSettingsStore();
  const [schemas, setSchemas] = useState<DatabaseSchema[]>([]);
  const [selectedSchema, setSelectedSchema] = useState<DatabaseSchema | null>(
    null
  );
  const [isDetecting, setIsDetecting] = useState(false);
  const [selectedTables, setSelectedTables] = useState<Set<string>>(new Set());
  const [generatedSQL, setGeneratedSQL] = useState("");
  const [queryType, setQueryType] = useState<"select" | "join" | "insert">(
    "select"
  );

  const [nodes, setNodes, onNodesChange] = useNodesState<Node>([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState<Edge>([]);

  const onConnect = useCallback(
    (params: Connection) => setEdges((eds) => addEdge(params, eds)),
    [setEdges]
  );

  useEffect(() => {
    if (repoPath) {
      detectDatabasesInRepo();
    }
  }, [repoPath]);

  const detectDatabasesInRepo = async () => {
    if (!repoPath) {
      alert("Please select a repository in Git Manager first");
      return;
    }

    setIsDetecting(true);
    try {
      const detected = await detectDatabases(repoPath);
      setSchemas(detected);

      if (detected.length > 0) {
        setSelectedSchema(detected[0]);
        visualizeSchema(detected[0]);
      } else {
        alert(
          "No database schemas found. Looking for: Prisma, Knex, TypeORM, SQL files, Sequelize."
        );
      }
    } catch (error: any) {
      alert("Failed to detect databases: " + error.message);
    } finally {
      setIsDetecting(false);
    }
  };

  const visualizeSchema = (schema: DatabaseSchema) => {
    const newNodes: Node[] = [];
    const newEdges: Edge[] = [];

    // Create nodes for tables
    schema.tables.forEach((table, index) => {
      const x = (index % 4) * 300 + 50;
      const y = Math.floor(index / 4) * 250 + 50;

      newNodes.push({
        id: table.name,
        type: "tableNode",
        position: { x, y },
        data: {
          label: table.name,
          columns: table.columns,
        },
      });
    });

    // Create edges for relationships
    schema.relationships.forEach((rel, index) => {
      newEdges.push({
        id: `rel-${index}`,
        source: rel.from.table,
        target: rel.to.table,
        label: rel.type,
        type: "smoothstep",
        animated: true,
        style: { stroke: "#10b981", strokeWidth: 2 },
      });
    });

    setNodes(newNodes);
    setEdges(newEdges);
  };

  const toggleTableSelection = (tableName: string) => {
    const newSelection = new Set(selectedTables);
    if (newSelection.has(tableName)) {
      newSelection.delete(tableName);
    } else {
      newSelection.add(tableName);
    }
    setSelectedTables(newSelection);
  };

  const generateQuery = () => {
    if (!selectedSchema || selectedTables.size === 0) {
      alert("Please select at least one table");
      return;
    }

    const tables = selectedSchema.tables.filter((t) =>
      selectedTables.has(t.name)
    );

    let sql = "";

    switch (queryType) {
      case "select":
        sql = generateSelectQuery(tables);
        break;
      case "join":
        sql = generateJoinQuery(tables, selectedSchema);
        break;
      case "insert":
        sql = generateInsertQuery(tables[0]);
        break;
    }

    setGeneratedSQL(sql);
  };

  const generateSelectQuery = (tables: Table[]): string => {
    const queries = tables.map((table) => {
      const columns = table.columns.map((col) => `  ${col.name}`).join(",\n");
      return `-- Select all from ${table.name}\nSELECT\n${columns}\nFROM ${table.name};\n`;
    });

    return queries.join("\n");
  };

  const generateJoinQuery = (
    tables: Table[],
    schema: DatabaseSchema
  ): string => {
    if (tables.length < 2) {
      return (
        "-- Need at least 2 tables for a JOIN query\n" +
        generateSelectQuery(tables)
      );
    }

    const mainTable = tables[0];
    const joinTables = tables.slice(1);

    // Find relationships
    const joins = joinTables
      .map((joinTable) => {
        const rel = schema.relationships.find(
          (r) =>
            (r.from.table === mainTable.name &&
              r.to.table === joinTable.name) ||
            (r.from.table === joinTable.name && r.to.table === mainTable.name)
        );

        if (rel) {
          return `  LEFT JOIN ${joinTable.name} ON ${rel.from.table}.${rel.from.column} = ${rel.to.table}.${rel.to.column}`;
        } else {
          return `  -- LEFT JOIN ${joinTable.name} ON ${mainTable.name}.id = ${
            joinTable.name
          }.${mainTable.name.toLowerCase()}_id`;
        }
      })
      .join("\n");

    const allColumns = tables
      .flatMap((t) => t.columns.map((col) => `${t.name}.${col.name}`))
      .join(",\n  ");

    return `-- Join query across selected tables\nSELECT\n  ${allColumns}\nFROM ${mainTable.name}\n${joins};`;
  };

  const generateInsertQuery = (table: Table): string => {
    const nonAutoColumns = table.columns.filter(
      (col) => !col.type.toLowerCase().includes("serial") && !col.isPrimaryKey
    );

    const columns = nonAutoColumns.map((col) => col.name).join(", ");
    const values = nonAutoColumns
      .map((col) => {
        if (col.type.toLowerCase().includes("int")) return "0";
        if (col.type.toLowerCase().includes("bool")) return "false";
        if (col.type.toLowerCase().includes("date")) return "'2025-01-01'";
        return "'value'";
      })
      .join(", ");

    return `-- Insert into ${table.name}\nINSERT INTO ${table.name} (${columns})\nVALUES (${values});`;
  };

  const downloadSQL = () => {
    if (!generatedSQL) return;

    const blob = new Blob([generatedSQL], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "query.sql";
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="p-6 max-w-full mx-auto h-screen flex flex-col">
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-3">
          <Database className="w-8 h-8 text-green-500" />
          <div>
            <h1 className="text-2xl font-bold">SQL Query Builder</h1>
            <p className="text-sm text-gray-500">
              Visual canvas-based query builder
            </p>
          </div>
        </div>
        <div className="flex gap-2">
          <button
            onClick={detectDatabasesInRepo}
            disabled={isDetecting || !repoPath}
            className="px-4 py-2 bg-green-500 text-white rounded-lg hover:bg-green-600 disabled:opacity-50 flex items-center gap-2"
          >
            <RefreshCw
              className={`w-4 h-4 ${isDetecting ? "animate-spin" : ""}`}
            />
            {isDetecting ? "Detecting..." : "Detect Schema"}
          </button>
        </div>
      </div>

      {/* Schema Status */}
      {schemas.length > 0 && (
        <div className="bg-green-50 border border-green-200 rounded-lg p-3 mb-4">
          <div className="flex items-center gap-3">
            <Database className="w-5 h-5 text-green-600" />
            <div className="flex-1">
              <div className="text-sm font-medium text-green-900">
                {schemas.length} schema(s) detected
              </div>
              <div className="text-xs text-green-700">
                {selectedSchema?.source}
              </div>
            </div>
            {schemas.length > 1 && (
              <select
                value={schemas.indexOf(selectedSchema!)}
                onChange={(e) => {
                  const schema = schemas[parseInt(e.target.value)];
                  setSelectedSchema(schema);
                  visualizeSchema(schema);
                }}
                className="text-sm border rounded px-2 py-1"
              >
                {schemas.map((schema, i) => (
                  <option key={i} value={i}>
                    {schema.type} - {schema.source.split("/").pop()}
                  </option>
                ))}
              </select>
            )}
          </div>
        </div>
      )}

      <div className="flex-1 grid grid-cols-4 gap-4">
        {/* Left Panel - Tables List */}
        <div className="bg-white rounded-lg shadow-sm border p-4 overflow-auto">
          <h2 className="font-semibold mb-3">
            Tables ({selectedSchema?.tables.length || 0})
          </h2>

          {!selectedSchema ? (
            <p className="text-sm text-gray-500">
              Click "Detect Schema" to begin
            </p>
          ) : (
            <div className="space-y-2">
              {selectedSchema.tables.map((table) => (
                <div
                  key={table.name}
                  className={`p-3 rounded-lg border cursor-pointer transition ${
                    selectedTables.has(table.name)
                      ? "bg-blue-50 border-blue-300"
                      : "hover:bg-gray-50"
                  }`}
                  onClick={() => toggleTableSelection(table.name)}
                >
                  <div className="flex items-center gap-2 mb-2">
                    <input
                      type="checkbox"
                      checked={selectedTables.has(table.name)}
                      onChange={() => {}}
                      className="rounded"
                    />
                    <TableIcon className="w-4 h-4" />
                    <span className="font-medium text-sm">{table.name}</span>
                  </div>
                  <div className="text-xs text-gray-500">
                    {table.columns.length} columns
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Query Type */}
          <div className="mt-6 pt-4 border-t">
            <h3 className="text-sm font-semibold mb-2">Query Type</h3>
            <div className="space-y-1">
              {(["select", "join", "insert"] as const).map((type) => (
                <label
                  key={type}
                  className="flex items-center gap-2 text-sm cursor-pointer"
                >
                  <input
                    type="radio"
                    name="queryType"
                    value={type}
                    checked={queryType === type}
                    onChange={(e) =>
                      setQueryType(
                        e.target.value as "select" | "join" | "insert"
                      )
                    }
                  />
                  <span className="capitalize">{type}</span>
                </label>
              ))}
            </div>
          </div>

          <button
            onClick={generateQuery}
            disabled={selectedTables.size === 0}
            className="w-full mt-4 px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 disabled:opacity-50 flex items-center justify-center gap-2"
          >
            <Play className="w-4 h-4" />
            Generate SQL
          </button>
        </div>

        {/* Center - Visual Canvas */}
        <div className="col-span-2 bg-white rounded-lg shadow-sm border overflow-hidden">
          {selectedSchema ? (
            <ReactFlow
              nodes={nodes}
              edges={edges}
              onNodesChange={onNodesChange}
              onEdgesChange={onEdgesChange}
              onConnect={onConnect}
              nodeTypes={nodeTypes}
              fitView
            >
              <Background />
              <Controls />
              <Panel
                position="top-left"
                className="bg-white/90 p-2 rounded text-xs"
              >
                <div className="flex items-center gap-2 mb-1">
                  <div className="w-3 h-3 bg-yellow-100 border border-yellow-400 rounded" />
                  <span>Primary Key</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 bg-green-100 border border-green-400 rounded" />
                  <span>Foreign Key</span>
                </div>
              </Panel>
            </ReactFlow>
          ) : (
            <div className="h-full flex items-center justify-center text-gray-400">
              <div className="text-center">
                <Database className="w-16 h-16 mx-auto mb-3 opacity-30" />
                <p>No schema loaded</p>
                <p className="text-sm mt-1">Detect a schema to begin</p>
              </div>
            </div>
          )}
        </div>

        {/* Right Panel - Generated SQL */}
        <div className="bg-white rounded-lg shadow-sm border p-4 flex flex-col">
          <div className="flex items-center justify-between mb-3">
            <h2 className="font-semibold">Generated SQL</h2>
            {generatedSQL && (
              <button
                onClick={downloadSQL}
                className="text-sm px-2 py-1 bg-gray-100 hover:bg-gray-200 rounded flex items-center gap-1"
              >
                <Download className="w-3 h-3" />
                Download
              </button>
            )}
          </div>

          {generatedSQL ? (
            <pre className="flex-1 bg-gray-900 text-green-400 p-4 rounded-lg overflow-auto text-xs font-mono">
              {generatedSQL}
            </pre>
          ) : (
            <div className="flex-1 flex items-center justify-center text-gray-400 text-sm">
              Select tables and click "Generate SQL"
            </div>
          )}

          {/* Relationships */}
          {selectedSchema && selectedSchema.relationships.length > 0 && (
            <div className="mt-4 pt-4 border-t">
              <h3 className="text-sm font-semibold mb-2 flex items-center gap-2">
                <Link2 className="w-4 h-4" />
                Relationships
              </h3>
              <div className="space-y-1 max-h-32 overflow-auto">
                {selectedSchema.relationships.map((rel, i) => (
                  <div key={i} className="text-xs bg-gray-50 p-2 rounded">
                    {rel.from.table}.{rel.from.column} → {rel.to.table}.
                    {rel.to.column}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

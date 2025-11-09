import { useState, useEffect, useCallback } from "react";
import {
  Database,
  RefreshCw,
  Play,
  Download,
  Table as TableIcon,
  Link2,
  Upload,
  Sparkles,
  FileText,
  AlertCircle,
  Trash2,
  Copy,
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
import { isClaudeInitialized } from "../services/claude";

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

// Sample schemas for quick start
const SAMPLE_SCHEMAS: Record<string, DatabaseSchema> = {
  ecommerce: {
    type: "postgresql",
    source: "Sample: E-commerce",
    tables: [
      {
        name: "users",
        columns: [
          { name: "id", type: "SERIAL", nullable: false, isPrimaryKey: true, isForeignKey: false },
          { name: "email", type: "VARCHAR(255)", nullable: false, isPrimaryKey: false, isForeignKey: false },
          { name: "username", type: "VARCHAR(100)", nullable: false, isPrimaryKey: false, isForeignKey: false },
          { name: "first_name", type: "VARCHAR(100)", nullable: true, isPrimaryKey: false, isForeignKey: false },
          { name: "last_name", type: "VARCHAR(100)", nullable: true, isPrimaryKey: false, isForeignKey: false },
          { name: "created_at", type: "TIMESTAMP", nullable: true, isPrimaryKey: false, isForeignKey: false },
        ],
      },
      {
        name: "products",
        columns: [
          { name: "id", type: "SERIAL", nullable: false, isPrimaryKey: true, isForeignKey: false },
          { name: "name", type: "VARCHAR(255)", nullable: false, isPrimaryKey: false, isForeignKey: false },
          { name: "description", type: "TEXT", nullable: true, isPrimaryKey: false, isForeignKey: false },
          { name: "price", type: "DECIMAL(10,2)", nullable: false, isPrimaryKey: false, isForeignKey: false },
          { name: "stock_quantity", type: "INTEGER", nullable: false, isPrimaryKey: false, isForeignKey: false },
          { name: "category", type: "VARCHAR(100)", nullable: true, isPrimaryKey: false, isForeignKey: false },
        ],
      },
      {
        name: "orders",
        columns: [
          { name: "id", type: "SERIAL", nullable: false, isPrimaryKey: true, isForeignKey: false },
          { name: "user_id", type: "INTEGER", nullable: false, isPrimaryKey: false, isForeignKey: true, references: { table: "users", column: "id" } },
          { name: "total_amount", type: "DECIMAL(10,2)", nullable: false, isPrimaryKey: false, isForeignKey: false },
          { name: "status", type: "VARCHAR(50)", nullable: true, isPrimaryKey: false, isForeignKey: false },
          { name: "created_at", type: "TIMESTAMP", nullable: true, isPrimaryKey: false, isForeignKey: false },
        ],
      },
      {
        name: "order_items",
        columns: [
          { name: "id", type: "SERIAL", nullable: false, isPrimaryKey: true, isForeignKey: false },
          { name: "order_id", type: "INTEGER", nullable: false, isPrimaryKey: false, isForeignKey: true, references: { table: "orders", column: "id" } },
          { name: "product_id", type: "INTEGER", nullable: false, isPrimaryKey: false, isForeignKey: true, references: { table: "products", column: "id" } },
          { name: "quantity", type: "INTEGER", nullable: false, isPrimaryKey: false, isForeignKey: false },
          { name: "unit_price", type: "DECIMAL(10,2)", nullable: false, isPrimaryKey: false, isForeignKey: false },
        ],
      },
    ],
    relationships: [
      { from: { table: "orders", column: "user_id" }, to: { table: "users", column: "id" }, type: "many-to-one" },
      { from: { table: "order_items", column: "order_id" }, to: { table: "orders", column: "id" }, type: "many-to-one" },
      { from: { table: "order_items", column: "product_id" }, to: { table: "products", column: "id" }, type: "many-to-one" },
    ],
  },
  blog: {
    type: "postgresql",
    source: "Sample: Blog System",
    tables: [
      {
        name: "authors",
        columns: [
          { name: "id", type: "SERIAL", nullable: false, isPrimaryKey: true, isForeignKey: false },
          { name: "name", type: "VARCHAR(100)", nullable: false, isPrimaryKey: false, isForeignKey: false },
          { name: "email", type: "VARCHAR(255)", nullable: false, isPrimaryKey: false, isForeignKey: false },
          { name: "bio", type: "TEXT", nullable: true, isPrimaryKey: false, isForeignKey: false },
        ],
      },
      {
        name: "posts",
        columns: [
          { name: "id", type: "SERIAL", nullable: false, isPrimaryKey: true, isForeignKey: false },
          { name: "author_id", type: "INTEGER", nullable: false, isPrimaryKey: false, isForeignKey: true, references: { table: "authors", column: "id" } },
          { name: "title", type: "VARCHAR(255)", nullable: false, isPrimaryKey: false, isForeignKey: false },
          { name: "content", type: "TEXT", nullable: false, isPrimaryKey: false, isForeignKey: false },
          { name: "status", type: "VARCHAR(20)", nullable: true, isPrimaryKey: false, isForeignKey: false },
          { name: "view_count", type: "INTEGER", nullable: true, isPrimaryKey: false, isForeignKey: false },
        ],
      },
      {
        name: "comments",
        columns: [
          { name: "id", type: "SERIAL", nullable: false, isPrimaryKey: true, isForeignKey: false },
          { name: "post_id", type: "INTEGER", nullable: false, isPrimaryKey: false, isForeignKey: true, references: { table: "posts", column: "id" } },
          { name: "author_name", type: "VARCHAR(100)", nullable: false, isPrimaryKey: false, isForeignKey: false },
          { name: "content", type: "TEXT", nullable: false, isPrimaryKey: false, isForeignKey: false },
          { name: "is_approved", type: "BOOLEAN", nullable: true, isPrimaryKey: false, isForeignKey: false },
        ],
      },
    ],
    relationships: [
      { from: { table: "posts", column: "author_id" }, to: { table: "authors", column: "id" }, type: "many-to-one" },
      { from: { table: "comments", column: "post_id" }, to: { table: "posts", column: "id" }, type: "many-to-one" },
    ],
  },
  hr: {
    type: "postgresql",
    source: "Sample: HR System",
    tables: [
      {
        name: "departments",
        columns: [
          { name: "id", type: "SERIAL", nullable: false, isPrimaryKey: true, isForeignKey: false },
          { name: "name", type: "VARCHAR(100)", nullable: false, isPrimaryKey: false, isForeignKey: false },
          { name: "code", type: "VARCHAR(20)", nullable: false, isPrimaryKey: false, isForeignKey: false },
          { name: "budget", type: "DECIMAL(12,2)", nullable: true, isPrimaryKey: false, isForeignKey: false },
        ],
      },
      {
        name: "employees",
        columns: [
          { name: "id", type: "SERIAL", nullable: false, isPrimaryKey: true, isForeignKey: false },
          { name: "employee_code", type: "VARCHAR(20)", nullable: false, isPrimaryKey: false, isForeignKey: false },
          { name: "first_name", type: "VARCHAR(100)", nullable: false, isPrimaryKey: false, isForeignKey: false },
          { name: "last_name", type: "VARCHAR(100)", nullable: false, isPrimaryKey: false, isForeignKey: false },
          { name: "email", type: "VARCHAR(255)", nullable: false, isPrimaryKey: false, isForeignKey: false },
          { name: "department_id", type: "INTEGER", nullable: false, isPrimaryKey: false, isForeignKey: true, references: { table: "departments", column: "id" } },
          { name: "job_title", type: "VARCHAR(100)", nullable: false, isPrimaryKey: false, isForeignKey: false },
          { name: "manager_id", type: "INTEGER", nullable: true, isPrimaryKey: false, isForeignKey: true, references: { table: "employees", column: "id" } },
          { name: "salary", type: "DECIMAL(10,2)", nullable: false, isPrimaryKey: false, isForeignKey: false },
        ],
      },
      {
        name: "projects",
        columns: [
          { name: "id", type: "SERIAL", nullable: false, isPrimaryKey: true, isForeignKey: false },
          { name: "name", type: "VARCHAR(200)", nullable: false, isPrimaryKey: false, isForeignKey: false },
          { name: "department_id", type: "INTEGER", nullable: false, isPrimaryKey: false, isForeignKey: true, references: { table: "departments", column: "id" } },
          { name: "budget", type: "DECIMAL(12,2)", nullable: true, isPrimaryKey: false, isForeignKey: false },
          { name: "status", type: "VARCHAR(20)", nullable: true, isPrimaryKey: false, isForeignKey: false },
        ],
      },
    ],
    relationships: [
      { from: { table: "employees", column: "department_id" }, to: { table: "departments", column: "id" }, type: "many-to-one" },
      { from: { table: "employees", column: "manager_id" }, to: { table: "employees", column: "id" }, type: "many-to-one" },
      { from: { table: "projects", column: "department_id" }, to: { table: "departments", column: "id" }, type: "many-to-one" },
    ],
  },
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
  const [queryType, setQueryType] = useState<"select" | "join" | "insert" | "update" | "delete" | "create">(
    "select"
  );
  const [aiPrompt, setAiPrompt] = useState("");
  const [isGenerating, setIsGenerating] = useState(false);
  const [optimizationResult, setOptimizationResult] = useState<{optimized: string; explanation: string} | null>(null);
  
  // Fine-grained query options
  const [selectedColumns, setSelectedColumns] = useState<Record<string, string[]>>({});
  const [whereConditions, setWhereConditions] = useState<Array<{table: string; column: string; operator: string; value: string}>>([]);
  const [groupByColumns, setGroupByColumns] = useState<Array<{table: string; column: string}>>([]);
  const [havingCondition, setHavingCondition] = useState("");
  const [orderByColumns, setOrderByColumns] = useState<Array<{table: string; column: string; direction: "ASC" | "DESC"}>>([]);
  const [limitValue, setLimitValue] = useState("");
  const [offsetValue, setOffsetValue] = useState("");
  const [distinctEnabled, setDistinctEnabled] = useState(false);
  const [joinType, setJoinType] = useState<"INNER" | "LEFT" | "RIGHT" | "FULL">("INNER");
  const [customPath, setCustomPath] = useState("");
  const [showCustomPathInput, setShowCustomPathInput] = useState(false);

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
      return;
    }

    setIsDetecting(true);
    // Reset previous data
    setSchemas([]);
    setSelectedSchema(null);
    setSelectedTables(new Set());
    setGeneratedSQL("");
    
    try {
      const detected = await detectDatabases(repoPath);
      
      if (detected.length > 0) {
        setSchemas(detected);
        setSelectedSchema(detected[0]);
        visualizeSchema(detected[0]);
      } else {
        // No schemas found
        setSchemas([]);
      }
    } catch (error: any) {
      console.error("Schema detection error:", error);
      setSchemas([]);
    } finally {
      setIsDetecting(false);
    }
  };

  const detectFromCustomPath = async () => {
    if (!customPath.trim()) {
      alert("Please enter a valid path");
      return;
    }

    setIsDetecting(true);
    // Reset previous data
    setSchemas([]);
    setSelectedSchema(null);
    setSelectedTables(new Set());
    setGeneratedSQL("");
    
    try {
      // Use aggressive mode for custom paths - tries all parsers on any file
      const detected = await detectDatabases(customPath.trim(), true);
      
      if (detected.length > 0) {
        setSchemas(detected);
        setSelectedSchema(detected[0]);
        visualizeSchema(detected[0]);
        const totalTables = detected.reduce((sum, s) => sum + s.tables.length, 0);
        alert(`✅ Successfully detected ${detected.length} schema(s) with ${totalTables} table(s) from custom path`);
      } else {
        setSchemas([]);
        alert("❌ Could not parse any database schemas from the specified path.\n\nTried all parsers: Mongoose (MongoDB), Sequelize, TypeORM, Prisma, SQL.\n\nPlease ensure the files contain valid model/schema definitions.");
      }
    } catch (error: any) {
      console.error("Custom path detection error:", error);
      alert("❌ Error reading from custom path: " + error.message);
      setSchemas([]);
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

  const generateAdvancedQuery = () => {
    if (!selectedSchema || selectedTables.size === 0) {
      alert("Please select at least one table");
      return;
    }

    const tables = selectedSchema.tables.filter((t) => selectedTables.has(t.name));
    let sql = "";

    if (queryType === "select" || queryType === "join") {
      // Build SELECT clause
      let selectClause = distinctEnabled ? "SELECT DISTINCT\n" : "SELECT\n";
      
      const columns: string[] = [];
      tables.forEach(table => {
        const tableCols = selectedColumns[table.name] || [];
        if (tableCols.length === 0) {
          // If no specific columns selected, select all
          table.columns.forEach(col => {
            columns.push(`  ${table.name}.${col.name}`);
          });
        } else {
          tableCols.forEach(col => {
            columns.push(`  ${table.name}.${col}`);
          });
        }
      });

      selectClause += columns.length > 0 ? columns.join(",\n") : "  *";
      sql = selectClause;

      // Build FROM clause
      sql += `\nFROM ${tables[0].name}`;

      // Build JOIN clauses
      if (queryType === "join" && tables.length > 1) {
        const mainTable = tables[0];
        const joinTables = tables.slice(1);

        joinTables.forEach(joinTable => {
          const rel = selectedSchema.relationships.find(
            r =>
              (r.from.table === mainTable.name && r.to.table === joinTable.name) ||
              (r.from.table === joinTable.name && r.to.table === mainTable.name)
          );

          if (rel) {
            sql += `\n${joinType} JOIN ${joinTable.name} ON ${rel.from.table}.${rel.from.column} = ${rel.to.table}.${rel.to.column}`;
          } else {
            sql += `\n${joinType} JOIN ${joinTable.name} ON ${mainTable.name}.id = ${joinTable.name}.${mainTable.name.toLowerCase()}_id`;
          }
        });
      }

      // Build WHERE clause
      if (whereConditions.length > 0) {
        const whereClauses = whereConditions.map(w => 
          `${w.table}.${w.column} ${w.operator} ${w.value}`
        );
        sql += `\nWHERE\n  ${whereClauses.join("\n  AND ")}`;
      }

      // Build GROUP BY clause
      if (groupByColumns.length > 0) {
        const groupByCols = groupByColumns.map(g => `${g.table}.${g.column}`);
        sql += `\nGROUP BY ${groupByCols.join(", ")}`;
      }

      // Build HAVING clause
      if (havingCondition.trim()) {
        sql += `\nHAVING ${havingCondition}`;
      }

      // Build ORDER BY clause
      if (orderByColumns.length > 0) {
        const orderByCols = orderByColumns.map(o => `${o.table}.${o.column} ${o.direction}`);
        sql += `\nORDER BY ${orderByCols.join(", ")}`;
      }

      // Build LIMIT clause
      if (limitValue.trim()) {
        sql += `\nLIMIT ${limitValue}`;
      }

      // Build OFFSET clause
      if (offsetValue.trim()) {
        sql += `\nOFFSET ${offsetValue}`;
      }

      sql += ";";
    } else {
      // For other query types, use the simple generators
      switch (queryType) {
        case "insert":
          sql = generateInsertQuery(tables[0]);
          break;
        case "update":
          sql = generateUpdateQuery(tables[0]);
          break;
        case "delete":
          sql = generateDeleteQuery(tables[0]);
          break;
        case "create":
          sql = generateCreateQuery(tables[0]);
          break;
      }
    }

    setGeneratedSQL(sql);
    setOptimizationResult(null);
  };

  const generateQuery = () => {
    generateAdvancedQuery();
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

  const generateUpdateQuery = (table: Table): string => {
    const nonPrimaryColumns = table.columns.filter((col) => !col.isPrimaryKey);
    const primaryKey = table.columns.find((col) => col.isPrimaryKey);

    const setClause = nonPrimaryColumns
      .map((col) => {
        if (col.type.toLowerCase().includes("int")) return `${col.name} = 0`;
        if (col.type.toLowerCase().includes("bool")) return `${col.name} = false`;
        if (col.type.toLowerCase().includes("date")) return `${col.name} = '2025-01-01'`;
        return `${col.name} = 'value'`;
      })
      .join(",\n  ");

    return `-- Update ${table.name}\nUPDATE ${table.name}\nSET\n  ${setClause}\nWHERE ${primaryKey?.name || "id"} = 1;`;
  };

  const generateDeleteQuery = (table: Table): string => {
    const primaryKey = table.columns.find((col) => col.isPrimaryKey);
    return `-- Delete from ${table.name}\nDELETE FROM ${table.name}\nWHERE ${primaryKey?.name || "id"} = 1;`;
  };

  const generateCreateQuery = (table: Table): string => {
    const columnDefs = table.columns
      .map((col) => {
        let def = `  ${col.name} ${col.type}`;
        if (col.isPrimaryKey) def += " PRIMARY KEY";
        return def;
      })
      .join(",\n");

    return `-- Create table ${table.name}\nCREATE TABLE IF NOT EXISTS ${table.name} (\n${columnDefs}\n);`;
  };

  const uploadSchemaFile = async () => {
    try {
      const filePath = await window.electronAPI.selectFile();
      if (!filePath) return;

      const result = await window.electronAPI.readFile(filePath);
      if (!result.success || !result.data) {
        alert("Failed to read file: " + result.error);
        return;
      }

      setIsDetecting(true);
      const { parseSchemaFromSQL } = await import("../services/claude");
      const parsed = await parseSchemaFromSQL(result.data);

      const newSchema: DatabaseSchema = {
        type: "SQL File",
        source: filePath,
        tables: parsed.tables,
        relationships: parsed.relationships || [],
      };

      setSchemas([...schemas, newSchema]);
      setSelectedSchema(newSchema);
      visualizeSchema(newSchema);
      setIsDetecting(false);
    } catch (error: any) {
      alert("Failed to parse schema: " + error.message);
      setIsDetecting(false);
    }
  };

  const generateWithAI = async () => {
    if (!selectedSchema) {
      alert("Please load a schema first");
      return;
    }

    if (!isClaudeInitialized()) {
      alert("Please set Claude API key in Settings");
      return;
    }

    if (!aiPrompt.trim()) {
      alert("Please enter a query description");
      return;
    }

    setIsGenerating(true);
    try {
      const { generateSQLQuery } = await import("../services/claude");
      const sql = await generateSQLQuery(aiPrompt, selectedSchema);
      setGeneratedSQL(sql);
      setOptimizationResult(null);
    } catch (error: any) {
      alert("Failed to generate SQL: " + error.message);
    } finally {
      setIsGenerating(false);
    }
  };

  const optimizeQuery = async () => {
    if (!generatedSQL.trim()) {
      alert("Please generate a query first");
      return;
    }

    if (!isClaudeInitialized()) {
      alert("Please set Claude API key in Settings");
      return;
    }

    setIsGenerating(true);
    try {
      const { optimizeSQLQuery } = await import("../services/claude");
      const result = await optimizeSQLQuery(generatedSQL);
      setOptimizationResult(result);
      setGeneratedSQL(result.optimized);
    } catch (error: any) {
      alert("Failed to optimize query: " + error.message);
    } finally {
      setIsGenerating(false);
    }
  };

  const copyToClipboard = () => {
    if (generatedSQL) {
      navigator.clipboard.writeText(generatedSQL);
      alert("SQL copied to clipboard!");
    }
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

  const loadSampleSchema = (sampleKey: string) => {
    const sample = SAMPLE_SCHEMAS[sampleKey];
    if (sample) {
      setSchemas([sample]);
      setSelectedSchema(sample);
      visualizeSchema(sample);
      setSelectedTables(new Set());
      setGeneratedSQL("");
      setOptimizationResult(null);
      // Reset advanced options
      setSelectedColumns({});
      setWhereConditions([]);
      setGroupByColumns([]);
      setHavingCondition("");
      setOrderByColumns([]);
      setLimitValue("");
      setOffsetValue("");
      setDistinctEnabled(false);
    }
  };

  const toggleColumnSelection = (tableName: string, columnName: string) => {
    setSelectedColumns(prev => {
      const tableCols = prev[tableName] || [];
      const newCols = tableCols.includes(columnName)
        ? tableCols.filter(c => c !== columnName)
        : [...tableCols, columnName];
      return { ...prev, [tableName]: newCols };
    });
  };

  const addWhereCondition = () => {
    const tables = Array.from(selectedTables);
    if (tables.length === 0 || !selectedSchema) return;
    
    const firstTable = selectedSchema.tables.find(t => t.name === tables[0]);
    if (!firstTable || firstTable.columns.length === 0) return;

    setWhereConditions(prev => [
      ...prev,
      {
        table: firstTable.name,
        column: firstTable.columns[0].name,
        operator: "=",
        value: "'value'"
      }
    ]);
  };

  const removeWhereCondition = (index: number) => {
    setWhereConditions(prev => prev.filter((_, i) => i !== index));
  };

  const addOrderBy = () => {
    const tables = Array.from(selectedTables);
    if (tables.length === 0 || !selectedSchema) return;
    
    const firstTable = selectedSchema.tables.find(t => t.name === tables[0]);
    if (!firstTable || firstTable.columns.length === 0) return;

    setOrderByColumns(prev => [
      ...prev,
      { table: firstTable.name, column: firstTable.columns[0].name, direction: "ASC" }
    ]);
  };

  const removeOrderBy = (index: number) => {
    setOrderByColumns(prev => prev.filter((_, i) => i !== index));
  };

  const addGroupBy = () => {
    const tables = Array.from(selectedTables);
    if (tables.length === 0 || !selectedSchema) return;
    
    const firstTable = selectedSchema.tables.find(t => t.name === tables[0]);
    if (!firstTable || firstTable.columns.length === 0) return;

    setGroupByColumns(prev => [
      ...prev,
      { table: firstTable.name, column: firstTable.columns[0].name }
    ]);
  };

  const removeGroupBy = (index: number) => {
    setGroupByColumns(prev => prev.filter((_, i) => i !== index));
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
          <select
            onChange={(e) => {
              if (e.target.value) loadSampleSchema(e.target.value);
            }}
            value=""
            className="px-4 py-2 border-2 border-purple-300 bg-purple-50 text-purple-700 rounded-lg hover:bg-purple-100 font-medium cursor-pointer transition"
            title="Load a sample schema to get started"
          >
            <option value="">📚 Load Sample Schema</option>
            <option value="ecommerce">🛒 E-commerce (4 tables)</option>
            <option value="blog">✍️ Blog System (3 tables)</option>
            <option value="hr">👥 HR System (3 tables)</option>
          </select>
          <button
            onClick={uploadSchemaFile}
            disabled={isDetecting}
            className="px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 disabled:opacity-50 flex items-center gap-2"
            title="Upload SQL schema file"
          >
            <Upload className="w-4 h-4" />
            Upload Schema
          </button>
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
          <button
            onClick={() => setShowCustomPathInput(!showCustomPathInput)}
            className="px-4 py-2 bg-purple-500 text-white rounded-lg hover:bg-purple-600 flex items-center gap-2"
            title="Detect from custom folder/file path"
          >
            <FileText className="w-4 h-4" />
            Custom Path
          </button>
        </div>
      </div>

      {/* Custom Path Input */}
      {showCustomPathInput && (
        <div className="bg-purple-50 border border-purple-200 rounded-lg p-4 mb-4">
          <div className="flex items-center gap-3">
            <div className="flex-1">
              <label className="text-sm font-medium text-purple-900 mb-2 block">
                Custom Folder or File Path
              </label>
              <input
                type="text"
                value={customPath}
                onChange={(e) => setCustomPath(e.target.value)}
                placeholder="e.g., C:\path\to\models or C:\path\to\user.model.js"
                className="w-full px-3 py-2 border border-purple-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
              />
              <p className="text-xs text-purple-700 mt-1">
                💡 Any file extension accepted - will try all parsers (Mongoose, Sequelize, TypeORM, Prisma, SQL)
              </p>
            </div>
            <button
              onClick={detectFromCustomPath}
              disabled={isDetecting || !customPath.trim()}
              className="px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 disabled:opacity-50 flex items-center gap-2"
            >
              <RefreshCw
                className={`w-4 h-4 ${isDetecting ? "animate-spin" : ""}`}
              />
              Detect
            </button>
          </div>
        </div>
      )}

      {/* Auto-Detection Status Banner */}
      {isDetecting && (
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-4">
          <div className="flex items-center gap-3">
            <RefreshCw className="w-5 h-5 text-blue-600 animate-spin" />
            <div className="flex-1">
              <div className="text-sm font-medium text-blue-900">
                🔍 Scanning repository for database schemas...
              </div>
              <div className="text-xs text-blue-700 mt-1">
                Looking for Mongoose, Prisma, TypeORM, Sequelize (.model.js), and SQL files in: {customPath || repoPath}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Schema Status - Success */}
      {!isDetecting && schemas.length > 0 && (
        <div className="bg-green-50 border border-green-200 rounded-lg p-3 mb-4">
          <div className="flex items-center gap-3">
            <Database className="w-5 h-5 text-green-600" />
            <div className="flex-1">
              <div className="text-sm font-medium text-green-900">
                ✅ Found {schemas.length} schema{schemas.length > 1 ? 's' : ''} ({selectedSchema?.tables.length || 0} table{selectedSchema?.tables.length !== 1 ? 's' : ''})
              </div>
              <div className="text-xs text-green-700">
                {selectedSchema?.source} • {selectedSchema?.type}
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

      {/* No Schemas Found - Empty State */}
      {!isDetecting && schemas.length === 0 && repoPath && (
        <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 mb-4">
          <div className="flex items-center gap-3">
            <AlertCircle className="w-5 h-5 text-yellow-600" />
            <div className="flex-1">
              <div className="text-sm font-medium text-yellow-900">
                No database schemas found in repository
              </div>
              <div className="text-xs text-yellow-700 mt-1">
                Searched for: Mongoose models, Prisma schema, TypeORM entities, Sequelize models (.model.js), SQL files
                <br />
                💡 Try: Use "Custom Path" button to specify a folder/file, upload a schema, or load a sample
              </div>
            </div>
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
              {repoPath ? "Click 'Detect Schema' or load a sample to begin" : "Select a repository in Git Manager first"}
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
            <div className="grid grid-cols-2 gap-2">
              {(["select", "join", "insert", "update", "delete", "create"] as const).map((type) => (
                <label
                  key={type}
                  className={`flex items-center justify-center gap-2 text-sm cursor-pointer py-2 px-3 rounded-lg border transition ${
                    queryType === type
                      ? "bg-blue-500 text-white border-blue-500"
                      : "bg-white hover:bg-gray-50 border-gray-300"
                  }`}
                >
                  <input
                    type="radio"
                    name="queryType"
                    value={type}
                    checked={queryType === type}
                    onChange={(e) =>
                      setQueryType(
                        e.target.value as "select" | "join" | "insert" | "update" | "delete" | "create"
                      )
                    }
                    className="hidden"
                  />
                  <span className="capitalize font-medium">{type}</span>
                </label>
              ))}
            </div>
          </div>

          {/* Advanced Query Options */}
          {(queryType === "select" || queryType === "join") && selectedTables.size > 0 && (
            <div className="mt-6 pt-4 border-t space-y-4">
              <h3 className="text-sm font-semibold">Advanced Options</h3>

              {/* Column Selection */}
              <div>
                <label className="flex items-center gap-2 text-xs font-medium text-gray-700 mb-2">
                  <input
                    type="checkbox"
                    checked={distinctEnabled}
                    onChange={(e) => setDistinctEnabled(e.target.checked)}
                    className="rounded"
                  />
                  SELECT DISTINCT
                </label>
                <details className="border rounded-lg p-2">
                  <summary className="text-xs font-medium cursor-pointer">Select Columns (leave empty for *)</summary>
                  <div className="mt-2 space-y-2 max-h-32 overflow-auto">
                    {Array.from(selectedTables).map(tableName => {
                      const table = selectedSchema?.tables.find(t => t.name === tableName);
                      return table ? (
                        <div key={tableName} className="text-xs">
                          <div className="font-medium text-gray-600">{tableName}:</div>
                          <div className="pl-2 space-y-1">
                            {table.columns.map(col => (
                              <label key={col.name} className="flex items-center gap-1">
                                <input
                                  type="checkbox"
                                  checked={(selectedColumns[tableName] || []).includes(col.name)}
                                  onChange={() => toggleColumnSelection(tableName, col.name)}
                                  className="rounded w-3 h-3"
                                />
                                <span>{col.name}</span>
                              </label>
                            ))}
                          </div>
                        </div>
                      ) : null;
                    })}
                  </div>
                </details>
              </div>

              {/* JOIN Type */}
              {queryType === "join" && (
                <div>
                  <label className="text-xs font-medium text-gray-700 block mb-1">JOIN Type:</label>
                  <select
                    value={joinType}
                    onChange={(e) => setJoinType(e.target.value as "INNER" | "LEFT" | "RIGHT" | "FULL")}
                    className="w-full text-xs border rounded px-2 py-1"
                  >
                    <option value="INNER">INNER JOIN</option>
                    <option value="LEFT">LEFT JOIN</option>
                    <option value="RIGHT">RIGHT JOIN</option>
                    <option value="FULL">FULL JOIN</option>
                  </select>
                </div>
              )}

              {/* WHERE Conditions */}
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-xs font-medium text-gray-700">WHERE Conditions:</label>
                  <button
                    onClick={addWhereCondition}
                    className="text-xs text-blue-600 hover:text-blue-700"
                  >
                    + Add
                  </button>
                </div>
                <div className="space-y-1">
                  {whereConditions.map((cond, idx) => (
                    <div key={idx} className="flex gap-1 text-xs">
                      <select
                        value={cond.table}
                        onChange={(e) => {
                          const newConds = [...whereConditions];
                          newConds[idx].table = e.target.value;
                          setWhereConditions(newConds);
                        }}
                        className="border rounded px-1 py-0.5 text-xs flex-1"
                      >
                        {Array.from(selectedTables).map(t => (
                          <option key={t} value={t}>{t}</option>
                        ))}
                      </select>
                      <select
                        value={cond.column}
                        onChange={(e) => {
                          const newConds = [...whereConditions];
                          newConds[idx].column = e.target.value;
                          setWhereConditions(newConds);
                        }}
                        className="border rounded px-1 py-0.5 text-xs flex-1"
                      >
                        {selectedSchema?.tables.find(t => t.name === cond.table)?.columns.map(c => (
                          <option key={c.name} value={c.name}>{c.name}</option>
                        ))}
                      </select>
                      <select
                        value={cond.operator}
                        onChange={(e) => {
                          const newConds = [...whereConditions];
                          newConds[idx].operator = e.target.value;
                          setWhereConditions(newConds);
                        }}
                        className="border rounded px-1 py-0.5 text-xs"
                      >
                        <option value="=">=</option>
                        <option value="!=">!=</option>
                        <option value=">">{'>'}</option>
                        <option value="<">{'<'}</option>
                        <option value=">=">{'≥'}</option>
                        <option value="<=">{'≤'}</option>
                        <option value="LIKE">LIKE</option>
                        <option value="IN">IN</option>
                      </select>
                      <input
                        type="text"
                        value={cond.value}
                        onChange={(e) => {
                          const newConds = [...whereConditions];
                          newConds[idx].value = e.target.value;
                          setWhereConditions(newConds);
                        }}
                        className="border rounded px-1 py-0.5 text-xs flex-1"
                      />
                      <button
                        onClick={() => removeWhereCondition(idx)}
                        className="text-red-600 hover:text-red-700"
                      >
                        ×
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              {/* GROUP BY */}
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-xs font-medium text-gray-700">GROUP BY:</label>
                  <button
                    onClick={addGroupBy}
                    className="text-xs text-blue-600 hover:text-blue-700"
                  >
                    + Add
                  </button>
                </div>
                <div className="space-y-1">
                  {groupByColumns.map((gb, idx) => (
                    <div key={idx} className="flex gap-1 text-xs">
                      <select
                        value={gb.table}
                        onChange={(e) => {
                          const newGB = [...groupByColumns];
                          newGB[idx].table = e.target.value;
                          setGroupByColumns(newGB);
                        }}
                        className="border rounded px-1 py-0.5 text-xs flex-1"
                      >
                        {Array.from(selectedTables).map(t => (
                          <option key={t} value={t}>{t}</option>
                        ))}
                      </select>
                      <select
                        value={gb.column}
                        onChange={(e) => {
                          const newGB = [...groupByColumns];
                          newGB[idx].column = e.target.value;
                          setGroupByColumns(newGB);
                        }}
                        className="border rounded px-1 py-0.5 text-xs flex-1"
                      >
                        {selectedSchema?.tables.find(t => t.name === gb.table)?.columns.map(c => (
                          <option key={c.name} value={c.name}>{c.name}</option>
                        ))}
                      </select>
                      <button
                        onClick={() => removeGroupBy(idx)}
                        className="text-red-600 hover:text-red-700"
                      >
                        ×
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              {/* HAVING */}
              {groupByColumns.length > 0 && (
                <div>
                  <label className="text-xs font-medium text-gray-700 block mb-1">HAVING:</label>
                  <input
                    type="text"
                    value={havingCondition}
                    onChange={(e) => setHavingCondition(e.target.value)}
                    placeholder="e.g., COUNT(*) > 5"
                    className="w-full text-xs border rounded px-2 py-1"
                  />
                </div>
              )}

              {/* ORDER BY */}
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-xs font-medium text-gray-700">ORDER BY:</label>
                  <button
                    onClick={addOrderBy}
                    className="text-xs text-blue-600 hover:text-blue-700"
                  >
                    + Add
                  </button>
                </div>
                <div className="space-y-1">
                  {orderByColumns.map((ob, idx) => (
                    <div key={idx} className="flex gap-1 text-xs">
                      <select
                        value={ob.table}
                        onChange={(e) => {
                          const newOB = [...orderByColumns];
                          newOB[idx].table = e.target.value;
                          setOrderByColumns(newOB);
                        }}
                        className="border rounded px-1 py-0.5 text-xs flex-1"
                      >
                        {Array.from(selectedTables).map(t => (
                          <option key={t} value={t}>{t}</option>
                        ))}
                      </select>
                      <select
                        value={ob.column}
                        onChange={(e) => {
                          const newOB = [...orderByColumns];
                          newOB[idx].column = e.target.value;
                          setOrderByColumns(newOB);
                        }}
                        className="border rounded px-1 py-0.5 text-xs flex-1"
                      >
                        {selectedSchema?.tables.find(t => t.name === ob.table)?.columns.map(c => (
                          <option key={c.name} value={c.name}>{c.name}</option>
                        ))}
                      </select>
                      <select
                        value={ob.direction}
                        onChange={(e) => {
                          const newOB = [...orderByColumns];
                          newOB[idx].direction = e.target.value as "ASC" | "DESC";
                          setOrderByColumns(newOB);
                        }}
                        className="border rounded px-1 py-0.5 text-xs"
                      >
                        <option value="ASC">ASC</option>
                        <option value="DESC">DESC</option>
                      </select>
                      <button
                        onClick={() => removeOrderBy(idx)}
                        className="text-red-600 hover:text-red-700"
                      >
                        ×
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              {/* LIMIT and OFFSET */}
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-xs font-medium text-gray-700 block mb-1">LIMIT:</label>
                  <input
                    type="number"
                    value={limitValue}
                    onChange={(e) => setLimitValue(e.target.value)}
                    placeholder="10"
                    className="w-full text-xs border rounded px-2 py-1"
                  />
                </div>
                <div>
                  <label className="text-xs font-medium text-gray-700 block mb-1">OFFSET:</label>
                  <input
                    type="number"
                    value={offsetValue}
                    onChange={(e) => setOffsetValue(e.target.value)}
                    placeholder="0"
                    className="w-full text-xs border rounded px-2 py-1"
                  />
                </div>
              </div>
            </div>
          )}

          <button
            onClick={generateQuery}
            disabled={selectedTables.size === 0}
            className="w-full mt-4 px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 disabled:opacity-50 flex items-center justify-center gap-2 font-semibold"
          >
            <Play className="w-4 h-4" />
            Generate SQL
          </button>

          {/* AI Query Generation */}
          <div className="mt-6 pt-4 border-t">
            <h3 className="text-sm font-semibold mb-2 flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-purple-500" />
              AI Query Builder
            </h3>
            <textarea
              value={aiPrompt}
              onChange={(e) => setAiPrompt(e.target.value)}
              placeholder="Describe your query in plain English... e.g., 'Get all users who made purchases in the last 30 days'"
              className="w-full text-sm border rounded-lg p-2 mb-2 min-h-[80px] focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20 outline-none"
              disabled={!selectedSchema || !isClaudeInitialized()}
            />
            <button
              onClick={generateWithAI}
              disabled={!selectedSchema || !aiPrompt.trim() || isGenerating || !isClaudeInitialized()}
              className="w-full px-4 py-2 bg-gradient-to-r from-purple-600 to-blue-600 text-white rounded-lg hover:from-purple-700 hover:to-blue-700 disabled:opacity-50 flex items-center justify-center gap-2 font-medium shadow-md"
              title={!isClaudeInitialized() ? "Set Claude API key in Settings" : undefined}
            >
              <Sparkles className="w-4 h-4" />
              {isGenerating ? "Generating..." : "Generate with AI"}
            </button>
          </div>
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
            <h2 className="font-semibold flex items-center gap-2">
              <FileText className="w-5 h-5 text-green-500" />
              Generated SQL
            </h2>
            {generatedSQL && (
              <div className="flex gap-1">
                <button
                  onClick={copyToClipboard}
                  className="text-sm px-2 py-1 bg-gray-100 hover:bg-gray-200 rounded flex items-center gap-1"
                  title="Copy to clipboard"
                >
                  <Copy className="w-3 h-3" />
                </button>
                <button
                  onClick={downloadSQL}
                  className="text-sm px-2 py-1 bg-gray-100 hover:bg-gray-200 rounded flex items-center gap-1"
                  title="Download SQL file"
                >
                  <Download className="w-3 h-3" />
                </button>
                <button
                  onClick={optimizeQuery}
                  disabled={isGenerating || !isClaudeInitialized()}
                  className="text-sm px-2 py-1 bg-purple-100 hover:bg-purple-200 text-purple-700 rounded flex items-center gap-1 disabled:opacity-50"
                  title={!isClaudeInitialized() ? "Set Claude API key in Settings" : "Optimize with AI"}
                >
                  <Sparkles className="w-3 h-3" />
                </button>
                <button
                  onClick={() => {setGeneratedSQL(""); setOptimizationResult(null);}}
                  className="text-sm px-2 py-1 bg-red-100 hover:bg-red-200 text-red-700 rounded flex items-center gap-1"
                  title="Clear query"
                >
                  <Trash2 className="w-3 h-3" />
                </button>
              </div>
            )}
          </div>

          {generatedSQL ? (
            <>
              <pre className="flex-1 bg-gray-900 text-green-400 p-4 rounded-lg overflow-auto text-xs font-mono mb-3">
                {generatedSQL}
              </pre>
              
              {/* Optimization Result */}
              {optimizationResult && (
                <div className="bg-purple-50 border border-purple-200 rounded-lg p-3 mb-3">
                  <h3 className="text-sm font-semibold text-purple-900 mb-2 flex items-center gap-2">
                    <Sparkles className="w-4 h-4" />
                    AI Optimization
                  </h3>
                  <p className="text-xs text-purple-700">{optimizationResult.explanation}</p>
                </div>
              )}
            </>
          ) : (
            <div className="flex-1 flex items-center justify-center text-gray-400 text-sm">
              <div className="text-center">
                <FileText className="w-12 h-12 mx-auto mb-2 opacity-30" />
                <p>Select tables and generate SQL</p>
                <p className="text-xs mt-1">or use AI Query Builder</p>
              </div>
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

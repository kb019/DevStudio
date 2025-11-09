/**
 * Database Detection Service
 * Automatically detects databases and schemas in a repository
 */

export type DatabaseType =
  | "postgresql"
  | "mysql"
  | "sqlite"
  | "mongodb"
  | "prisma"
  | "SQL File"
  | "unknown";

export interface DatabaseSchema {
  type: DatabaseType;
  connectionString?: string;
  tables: Table[];
  relationships: Relationship[];
  source: string; // File path where schema was found
}

export interface Table {
  name: string;
  columns: Column[];
  primaryKey?: string[];
  indexes?: Index[];
}

export interface Column {
  name: string;
  type: string;
  nullable: boolean;
  defaultValue?: string;
  isPrimaryKey: boolean;
  isForeignKey: boolean;
  references?: { table: string; column: string };
}

export interface Relationship {
  from: { table: string; column: string };
  to: { table: string; column: string };
  type: "one-to-one" | "one-to-many" | "many-to-many" | "many-to-one";
}

export interface Index {
  name: string;
  columns: string[];
  unique: boolean;
}

/**
 * Detect databases in a repository
 */
export async function detectDatabases(
  repoPath: string
): Promise<DatabaseSchema[]> {
  const schemas: DatabaseSchema[] = [];

  // Check for Prisma
  const prismaSchema = await detectPrisma(repoPath);
  if (prismaSchema) schemas.push(prismaSchema);

  // Check for Knex
  const knexSchema = await detectKnex(repoPath);
  if (knexSchema) schemas.push(knexSchema);

  // Check for TypeORM
  const typeormSchema = await detectTypeORM(repoPath);
  if (typeormSchema) schemas.push(typeormSchema);

  // Check for SQL files
  const sqlSchemas = await detectSQLFiles(repoPath);
  schemas.push(...sqlSchemas);

  // Check for Sequelize
  const sequelizeSchema = await detectSequelize(repoPath);
  if (sequelizeSchema) schemas.push(sequelizeSchema);

  return schemas;
}

/**
 * Detect Prisma schema
 */
async function detectPrisma(repoPath: string): Promise<DatabaseSchema | null> {
  try {
    const prismaPath = `${repoPath}/prisma/schema.prisma`;
    const result = await window.electronAPI.readFile(prismaPath);

    if (!result.success || !result.data) return null;

    const schema = parsePrismaSchema(result.data);
    return {
      ...schema,
      type: "prisma",
      source: prismaPath,
    };
  } catch (error) {
    return null;
  }
}

/**
 * Parse Prisma schema
 */
function parsePrismaSchema(
  content: string
): Omit<DatabaseSchema, "type" | "source"> {
  const tables: Table[] = [];
  const relationships: Relationship[] = [];

  // Extract models
  const modelRegex = /model\s+(\w+)\s*{([^}]+)}/g;
  let match;

  while ((match = modelRegex.exec(content)) !== null) {
    const tableName = match[1];
    const modelContent = match[2];

    const columns: Column[] = [];
    const fieldLines = modelContent
      .split("\n")
      .map((l) => l.trim())
      .filter((l) => l && !l.startsWith("//") && !l.startsWith("@@"));

    for (const line of fieldLines) {
      const fieldMatch = line.match(/(\w+)\s+(\w+)(\??)\s*(.*)?/);
      if (!fieldMatch) continue;

      const [, name, type, optional, modifiers] = fieldMatch;
      const isPrimary = modifiers?.includes("@id") || false;
      const isForeign = modifiers?.includes("@relation") || false;

      columns.push({
        name,
        type,
        nullable: optional === "?",
        isPrimaryKey: isPrimary,
        isForeignKey: isForeign,
      });

      // Extract relationships
      if (isForeign) {
        const relationMatch = modifiers.match(
          /@relation\([^)]*fields:\s*\[(\w+)\][^)]*references:\s*\[(\w+)\]/
        );
        if (relationMatch) {
          relationships.push({
            from: { table: tableName, column: relationMatch[1] },
            to: { table: type, column: relationMatch[2] },
            type: "many-to-one",
          });
        }
      }
    }

    tables.push({ name: tableName, columns });
  }

  return { tables, relationships };
}

/**
 * Detect Knex migrations
 */
async function detectKnex(repoPath: string): Promise<DatabaseSchema | null> {
  try {
    // Check for knexfile.js
    const knexfilePath = `${repoPath}/knexfile.js`;
    const knexfileResult = await window.electronAPI.readFile(knexfilePath);
    if (!knexfileResult.success) return null;

    // Look for migrations directory
    const migrationsPath = `${repoPath}/migrations`;
    const files = await window.electronAPI.listFiles(migrationsPath);
    if (!files.success || !files.data) return null;

    // Parse migration files
    const tables: Table[] = [];
    for (const file of files.data.filter((f) => f.endsWith(".js"))) {
      const fileContent = await window.electronAPI.readFile(file);
      if (fileContent.success && fileContent.data) {
        const parsed = parseKnexMigration(fileContent.data);
        tables.push(...parsed);
      }
    }

    return {
      type: "postgresql", // Default, could be mysql/sqlite
      tables,
      relationships: [],
      source: migrationsPath,
    };
  } catch (error) {
    return null;
  }
}

/**
 * Parse Knex migration file
 */
function parseKnexMigration(content: string): Table[] {
  const tables: Table[] = [];
  const createTableRegex =
    /createTable\(['"](\w+)['"],\s*(?:function|)\s*\(([^)]+)\)\s*{([^}]+)}/g;
  let match;

  while ((match = createTableRegex.exec(content)) !== null) {
    const tableName = match[1];
    const tableContent = match[3];

    const columns: Column[] = [];
    // Simple parsing - could be more sophisticated
    const columnLines = tableContent.split(";").filter((l) => l.trim());

    for (const line of columnLines) {
      const columnMatch = line.match(/(\w+)\.(\w+)\(['"](\w+)['"]/);
      if (columnMatch) {
        const [, , type, name] = columnMatch;
        columns.push({
          name,
          type,
          nullable: !line.includes(".notNullable()"),
          isPrimaryKey: line.includes(".primary()"),
          isForeignKey: false,
        });
      }
    }

    tables.push({ name: tableName, columns });
  }

  return tables;
}

/**
 * Detect TypeORM entities
 */
async function detectTypeORM(repoPath: string): Promise<DatabaseSchema | null> {
  try {
    // Look for entity files
    const result = await window.electronAPI.listFiles(repoPath);
    if (!result.success || !result.data) return null;

    const entityFiles = result.data.filter(
      (f) => f.includes(".entity.") && (f.endsWith(".ts") || f.endsWith(".js"))
    );

    if (entityFiles.length === 0) return null;

    const tables: Table[] = [];
    for (const file of entityFiles) {
      const fileContent = await window.electronAPI.readFile(file);
      if (fileContent.success && fileContent.data) {
        const parsed = parseTypeORMEntity(fileContent.data);
        if (parsed) tables.push(parsed);
      }
    }

    return {
      type: "postgresql",
      tables,
      relationships: [],
      source: repoPath,
    };
  } catch (error) {
    return null;
  }
}

/**
 * Parse TypeORM entity
 */
function parseTypeORMEntity(content: string): Table | null {
  const classMatch = content.match(/@Entity\(['"]*(\w+)['"]*\)/);
  if (!classMatch) return null;

  const tableName = classMatch[1];
  const columns: Column[] = [];

  // Extract columns
  const columnRegex = /@Column\([^)]*\)\s+(\w+):\s*(\w+)/g;
  let match;

  while ((match = columnRegex.exec(content)) !== null) {
    columns.push({
      name: match[1],
      type: match[2],
      nullable: false,
      isPrimaryKey: false,
      isForeignKey: false,
    });
  }

  // Extract primary keys
  const pkRegex = /@PrimaryColumn\([^)]*\)\s+(\w+)/g;
  let pkMatch: RegExpExecArray | null;
  while ((pkMatch = pkRegex.exec(content)) !== null) {
    const pkCol = columns.find((c) => c.name === pkMatch![1]);
    if (pkCol) pkCol.isPrimaryKey = true;
  }

  return { name: tableName, columns };
}

/**
 * Detect SQL schema files
 */
async function detectSQLFiles(repoPath: string): Promise<DatabaseSchema[]> {
  try {
    const result = await window.electronAPI.listFiles(repoPath);
    if (!result.success || !result.data) return [];

    const sqlFiles = result.data.filter((f) => f.endsWith(".sql"));
    const schemas: DatabaseSchema[] = [];

    for (const file of sqlFiles) {
      const fileContent = await window.electronAPI.readFile(file);
      if (fileContent.success && fileContent.data) {
        const schema = parseSQLSchema(fileContent.data);
        if (schema.tables.length > 0) {
          schemas.push({
            ...schema,
            type: detectSQLType(fileContent.data),
            source: file,
          });
        }
      }
    }

    return schemas;
  } catch (error) {
    return [];
  }
}

/**
 * Parse SQL CREATE TABLE statements
 */
function parseSQLSchema(
  content: string
): Omit<DatabaseSchema, "type" | "source"> {
  const tables: Table[] = [];
  const relationships: Relationship[] = [];

  const createTableRegex =
    /CREATE\s+TABLE\s+(?:IF\s+NOT\s+EXISTS\s+)?`?(\w+)`?\s*\(([^;]+)\)/gi;
  let match;

  while ((match = createTableRegex.exec(content)) !== null) {
    const tableName = match[1];
    const tableContent = match[2];

    const columns: Column[] = [];
    const lines = tableContent
      .split(",")
      .map((l) => l.trim())
      .filter((l) => l);

    for (const line of lines) {
      // Skip constraints
      if (
        line.toUpperCase().startsWith("PRIMARY") ||
        line.toUpperCase().startsWith("FOREIGN") ||
        line.toUpperCase().startsWith("UNIQUE") ||
        line.toUpperCase().startsWith("INDEX")
      ) {
        // Parse foreign keys
        const fkMatch = line.match(
          /FOREIGN\s+KEY\s*\(`?(\w+)`?\)\s+REFERENCES\s+`?(\w+)`?\s*\(`?(\w+)`?\)/i
        );
        if (fkMatch) {
          relationships.push({
            from: { table: tableName, column: fkMatch[1] },
            to: { table: fkMatch[2], column: fkMatch[3] },
            type: "many-to-one",
          });
        }
        continue;
      }

      const columnMatch = line.match(/`?(\w+)`?\s+(\w+(?:\([^)]+\))?)(.*)/i);
      if (columnMatch) {
        const [, name, type, modifiers] = columnMatch;
        columns.push({
          name,
          type,
          nullable: !modifiers.toUpperCase().includes("NOT NULL"),
          isPrimaryKey: modifiers.toUpperCase().includes("PRIMARY KEY"),
          isForeignKey: false,
        });
      }
    }

    tables.push({ name: tableName, columns });
  }

  return { tables, relationships };
}

/**
 * Detect SQL database type from content
 */
function detectSQLType(content: string): DatabaseType {
  const upper = content.toUpperCase();
  if (upper.includes("SERIAL") || upper.includes("NEXTVAL"))
    return "postgresql";
  if (upper.includes("AUTO_INCREMENT")) return "mysql";
  if (upper.includes("AUTOINCREMENT")) return "sqlite";
  return "unknown";
}

/**
 * Detect Sequelize models
 */
async function detectSequelize(
  repoPath: string
): Promise<DatabaseSchema | null> {
  try {
    const result = await window.electronAPI.listFiles(repoPath);
    if (!result.success || !result.data) return null;

    const modelFiles = result.data.filter(
      (f) => f.includes("/models/") && (f.endsWith(".js") || f.endsWith(".ts"))
    );

    if (modelFiles.length === 0) return null;

    const tables: Table[] = [];
    for (const file of modelFiles) {
      const fileContent = await window.electronAPI.readFile(file);
      if (fileContent.success && fileContent.data) {
        const parsed = parseSequelizeModel(fileContent.data);
        if (parsed) tables.push(parsed);
      }
    }

    if (tables.length === 0) return null;

    return {
      type: "postgresql",
      tables,
      relationships: [],
      source: `${repoPath}/models`,
    };
  } catch (error) {
    return null;
  }
}

/**
 * Parse Sequelize model
 */
function parseSequelizeModel(content: string): Table | null {
  // Look for sequelize.define
  const defineMatch = content.match(/sequelize\.define\(['"](\w+)['"]/);
  if (!defineMatch) return null;

  const tableName = defineMatch[1];
  const columns: Column[] = [];

  // Extract field definitions
  const fieldsMatch = content.match(/define\([^,]+,\s*{([^}]+)}/);
  if (!fieldsMatch) return null;

  // Simple parsing - this could be more sophisticated
  const fieldLines = fieldsMatch[1].split("\n").filter((l) => l.includes(":"));

  for (const line of fieldLines) {
    const nameMatch = line.match(/(\w+):/);
    const typeMatch = line.match(/type:\s*DataTypes\.(\w+)/);

    if (nameMatch && typeMatch) {
      columns.push({
        name: nameMatch[1],
        type: typeMatch[1],
        nullable: !line.includes("allowNull: false"),
        isPrimaryKey: line.includes("primaryKey: true"),
        isForeignKey: false,
      });
    }
  }

  return { name: tableName, columns };
}

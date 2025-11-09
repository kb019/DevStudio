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
  repoPath: string,
  aggressive: boolean = false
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

  // If aggressive mode (custom path), try to parse all files regardless of extension
  if (aggressive) {
    const aggressiveSchemas = await detectAggressively(repoPath);
    schemas.push(...aggressiveSchemas);
  }

  return schemas;
}

/**
 * Aggressive detection - tries to parse any file in the path
 */
async function detectAggressively(
  path: string
): Promise<DatabaseSchema[]> {
  const schemas: DatabaseSchema[] = [];

  try {
    // Check if it's a single file
    const fileContent = await window.electronAPI.readFile(path);
    if (fileContent.success && fileContent.data) {
      // Try all parsers on this single file
      const parsed = tryAllParsers(fileContent.data, path);
      if (parsed) schemas.push(parsed);
      return schemas;
    }
  } catch (error) {
    // Not a file, try as directory
  }

  try {
    // List all files in directory
    const result = await window.electronAPI.listFiles(path);
    if (!result.success || !result.data) return schemas;

    // Try to parse each file with all parsers
    for (const file of result.data) {
      // Skip node_modules and other common exclude patterns
      if (file.includes('node_modules') || file.includes('.git')) continue;
      
      const fileContent = await window.electronAPI.readFile(file);
      if (fileContent.success && fileContent.data) {
        const parsed = tryAllParsers(fileContent.data, file);
        if (parsed) {
          // Check if not already added
          if (!schemas.some(s => s.source === parsed.source)) {
            schemas.push(parsed);
          }
        }
      }
    }
  } catch (error) {
    console.error("Aggressive detection error:", error);
  }

  return schemas;
}

/**
 * Try all available parsers on file content
 */
function tryAllParsers(content: string, filePath: string): DatabaseSchema | null {
  // Try Mongoose parser first (for MongoDB)
  if (content.includes('mongoose.Schema') || content.includes('mongoose.model')) {
    const mongooseTable = parseMongooseModel(content);
    if (mongooseTable) {
      return {
        type: "mongodb",
        tables: [mongooseTable],
        relationships: [],
        source: filePath,
      };
    }
  }

  // Try Sequelize parser
  const sequelizeTable = parseSequelizeModel(content);
  if (sequelizeTable) {
    return {
      type: "postgresql",
      tables: [sequelizeTable],
      relationships: [],
      source: filePath,
    };
  }

  // Try TypeORM parser
  const typeormTable = parseTypeORMEntity(content);
  if (typeormTable) {
    return {
      type: "postgresql",
      tables: [typeormTable],
      relationships: [],
      source: filePath,
    };
  }

  // Try SQL parser
  const sqlSchema = parseSQLSchema(content);
  if (sqlSchema.tables.length > 0) {
    return {
      ...sqlSchema,
      type: detectSQLType(content),
      source: filePath,
    };
  }

  // Try Prisma parser
  if (content.includes('model ') && content.includes('{')) {
    const prismaSchema = parsePrismaSchema(content);
    if (prismaSchema.tables.length > 0) {
      return {
        ...prismaSchema,
        type: "prisma",
        source: filePath,
      };
    }
  }

  return null;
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
      (f) => 
        (f.includes("/models/") || f.includes("\\models\\") || 
         f.endsWith(".model.js") || f.endsWith(".model.ts")) && 
        (f.endsWith(".js") || f.endsWith(".ts"))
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
  // Look for sequelize.define or Model.init patterns
  let tableName: string | null = null;
  let defineMatch = content.match(/sequelize\.define\(['"](\w+)['"]/);
  
  if (defineMatch) {
    tableName = defineMatch[1];
  } else {
    // Try to extract from class name or file-based pattern
    const classMatch = content.match(/class\s+(\w+)\s+extends/);
    if (classMatch) {
      tableName = classMatch[1];
    } else {
      // Try to get from Model.init tableName option
      const tableNameMatch = content.match(/tableName:\s*['"](\w+)['"]/);
      if (tableNameMatch) {
        tableName = tableNameMatch[1];
      }
    }
  }

  if (!tableName) return null;

  const columns: Column[] = [];

  // Extract field definitions - try multiple patterns
  let fieldsMatch = content.match(/define\([^,]+,\s*{([^}]+)}/s);
  if (!fieldsMatch) {
    fieldsMatch = content.match(/init\(\s*{([^}]+)}/s);
  }
  if (!fieldsMatch) {
    // Try to extract from schema object
    fieldsMatch = content.match(/schema\s*[=:]\s*{([^}]+)}/s);
  }

  if (fieldsMatch) {
    // Parse field definitions
    const fieldContent = fieldsMatch[1];
    
    // Match field definitions: fieldName: { type: DataTypes.STRING, ... }
    const fieldPattern = /(\w+)\s*:\s*{([^}]+)}/g;
    let match;
    
    while ((match = fieldPattern.exec(fieldContent)) !== null) {
      const fieldName = match[1];
      const fieldProps = match[2];
      
      // Skip if not a column definition (like timestamps, etc.)
      if (!fieldProps.includes('type') && !fieldProps.includes('Type')) continue;
      
      const typeMatch = fieldProps.match(/[tT]ype:\s*(?:DataTypes\.|Sequelize\.)?(\w+)/);
      if (typeMatch) {
        columns.push({
          name: fieldName,
          type: typeMatch[1],
          nullable: !fieldProps.includes("allowNull: false") && !fieldProps.includes("allowNull:false"),
          isPrimaryKey: fieldProps.includes("primaryKey: true") || fieldProps.includes("primaryKey:true"),
          isForeignKey: fieldProps.includes("references:") || fieldProps.includes("references :"),
        });
      }
    }
  }

  // If no columns found, return null
  if (columns.length === 0) return null;

  return { name: tableName, columns };
}

/**
 * Parse Mongoose model
 */
function parseMongooseModel(content: string): Table | null {
  // Extract model name from mongoose.model() call
  let tableName: string | null = null;
  
  // Try: mongoose.model("ModelName", schema)
  let modelMatch = content.match(/mongoose\.model\(\s*['"](\w+)['"]/);
  if (modelMatch) {
    tableName = modelMatch[1];
  }
  
  // Try: export const ModelName = mongoose.model(...)
  if (!tableName) {
    const exportMatch = content.match(/export\s+(?:const|let|var)\s+(\w+)\s*=\s*mongoose\.model/);
    if (exportMatch) {
      tableName = exportMatch[1];
    }
  }

  if (!tableName) return null;

  const columns: Column[] = [];

  // Extract schema definition
  // Pattern: new mongoose.Schema({ ... })
  const schemaMatch = content.match(/new\s+mongoose\.Schema\s*\(\s*{([^}]+)}/s);
  if (!schemaMatch) return null;

  const schemaContent = schemaMatch[1];

  // Parse fields from schema
  // Pattern: fieldName: { type: String, required: true, ... }
  const fieldPattern = /(\w+)\s*:\s*{([^}]+)}/g;
  let match;

  while ((match = fieldPattern.exec(schemaContent)) !== null) {
    const fieldName = match[1];
    const fieldProps = match[2];

    // Extract type
    const typeMatch = fieldProps.match(/type:\s*(\w+)/);
    if (!typeMatch) continue;

    const mongoType = typeMatch[1];
    
    // Map MongoDB types to SQL-like types for display
    const sqlType = mapMongoTypeToSQL(mongoType);

    // Check constraints
    const isRequired = fieldProps.includes('required: true') || fieldProps.includes('required:true');
    const isPrimary = fieldName === '_id' || fieldName === 'id';

    columns.push({
      name: fieldName,
      type: sqlType,
      nullable: !isRequired,
      isPrimaryKey: isPrimary,
      isForeignKey: false,
    });
  }

  // Add default MongoDB _id field if not present
  if (!columns.some(c => c.name === '_id')) {
    columns.unshift({
      name: '_id',
      type: 'ObjectId',
      nullable: false,
      isPrimaryKey: true,
      isForeignKey: false,
    });
  }

  // Add timestamps fields if enabled
  if (content.includes('timestamps: true') || content.includes('timestamps:true')) {
    if (!columns.some(c => c.name === 'createdAt')) {
      columns.push({
        name: 'createdAt',
        type: 'Date',
        nullable: false,
        isPrimaryKey: false,
        isForeignKey: false,
      });
    }
    if (!columns.some(c => c.name === 'updatedAt')) {
      columns.push({
        name: 'updatedAt',
        type: 'Date',
        nullable: false,
        isPrimaryKey: false,
        isForeignKey: false,
      });
    }
  }

  if (columns.length === 0) return null;

  return { name: tableName, columns };
}

/**
 * Map MongoDB types to SQL-like types for display
 */
function mapMongoTypeToSQL(mongoType: string): string {
  const typeMap: Record<string, string> = {
    'String': 'VARCHAR(255)',
    'Number': 'INTEGER',
    'Boolean': 'BOOLEAN',
    'Date': 'TIMESTAMP',
    'ObjectId': 'ObjectId',
    'Array': 'JSON',
    'Object': 'JSON',
    'Mixed': 'JSON',
    'Buffer': 'BYTEA',
    'Decimal128': 'DECIMAL',
  };
  
  return typeMap[mongoType] || mongoType;
}

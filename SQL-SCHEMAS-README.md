# 📊 Sample SQL Schemas for Query Builder

This folder contains three comprehensive SQL schema files to test all features of the SQL Query Builder.

## 🗃️ Available Schemas

### 1. **sample-schema.sql** - E-commerce Database
**Best for:** Complex queries, joins, and comprehensive testing

**Tables (8):**
- `users` - Customer accounts
- `products` - Product catalog
- `orders` - Order management
- `order_items` - Order line items
- `reviews` - Product reviews
- `shopping_carts` - Shopping cart items
- `addresses` - Shipping/billing addresses
- `categories` - Product categories

**Features:**
- ✅ One-to-Many relationships (users → orders, products → order_items)
- ✅ Many-to-Many relationships (implicit through order_items)
- ✅ Self-referencing (categories → parent_category)
- ✅ Indexes for performance
- ✅ Views for common queries
- ✅ 250+ lines of example queries for all SQL operations

**Perfect for testing:**
- Complex JOINs across multiple tables
- Aggregation queries (sales reports, user statistics)
- Window functions and CTEs
- Subqueries and nested queries

---

### 2. **sample-schema-simple.sql** - Blog System
**Best for:** Quick testing and learning

**Tables (5):**
- `authors` - Blog authors
- `posts` - Blog posts
- `comments` - Post comments
- `tags` - Content tags
- `post_tags` - Many-to-Many relationship

**Features:**
- ✅ Simple structure, easy to understand
- ✅ Many-to-Many relationship example
- ✅ Basic foreign key relationships
- ✅ Common blog queries

**Perfect for testing:**
- Basic SELECT and JOIN operations
- Many-to-Many relationships
- Simple aggregations
- Quick AI query generation

---

### 3. **sample-schema-hr.sql** - Company HR System
**Best for:** Business logic and hierarchical data

**Tables (8):**
- `departments` - Company departments
- `employees` - Employee information
- `projects` - Project management
- `employee_projects` - Project assignments
- `attendance` - Attendance tracking
- `leave_requests` - Leave management
- `performance_reviews` - Performance evaluations
- `payroll` - Payroll records

**Features:**
- ✅ Self-referencing (employees → manager)
- ✅ Hierarchical data (department managers)
- ✅ Circular references (departments ↔ employees)
- ✅ Complex business logic
- ✅ Time-based queries

**Perfect for testing:**
- Self-referencing JOINs
- Hierarchical queries
- Business logic queries
- Time-series analysis
- Complex aggregations

---

## 🚀 How to Use

### Method 1: Upload Schema File
1. Open **SQL Query Builder** in the app
2. Click **"Upload Schema"** button (top right)
3. Select any of the `.sql` files
4. Wait for AI to parse the schema (~5-10 seconds)
5. Start building queries!

### Method 2: Auto-detect (if using Git repository)
1. Copy any schema file to your repository
2. Click **"Detect Schema"** button
3. The app will find and parse SQL files

---

## 📝 Query Examples in Each File

Each schema file includes **extensive example queries** for:

### ✅ SELECT Queries
- Basic SELECT with WHERE
- ORDER BY and LIMIT
- Aggregations (COUNT, SUM, AVG)
- GROUP BY and HAVING
- Subqueries in SELECT

### ✅ JOIN Queries
- INNER JOIN
- LEFT/RIGHT JOIN
- Multiple JOINs (3+ tables)
- Self-referencing JOINs
- JOINs with WHERE conditions

### ✅ INSERT Queries
- Single row INSERT
- Multiple row INSERT
- INSERT with SELECT
- INSERT with conflict handling

### ✅ UPDATE Queries
- Simple UPDATE with WHERE
- UPDATE multiple columns
- UPDATE with calculations
- UPDATE with JOINs
- UPDATE with subqueries

### ✅ DELETE Queries
- DELETE with WHERE
- DELETE with date conditions
- DELETE with subqueries
- DELETE with JOINs

### ✅ CREATE Queries
- CREATE TABLE with constraints
- Primary and Foreign keys
- CHECK constraints
- DEFAULT values
- Indexes

### ✅ Advanced Queries
- Common Table Expressions (CTEs)
- Window Functions
- UNION/UNION ALL
- CASE statements
- Complex subqueries

---

## 🤖 AI Query Generation Examples

Each schema includes **10+ AI prompts** you can try. Here are some examples:

### E-commerce:
- *"Show me all active users who have made more than 5 orders"*
- *"Get the top 10 best selling products with their total revenue"*
- *"Find users who have items in their shopping cart but haven't made any orders"*

### Blog:
- *"Show me the most popular posts by view count"*
- *"Get all authors with their total post count and latest post"*
- *"Find posts that have more than 5 comments"*

### HR System:
- *"Show me all employees who have been with the company for more than 2 years"*
- *"Get department-wise headcount and total salary budget"*
- *"Find employees who are working on more than 3 active projects"*

---

## 💡 Tips for Best Results

### For Manual Query Building:
1. **Select tables** from the left panel (checkbox)
2. **Choose query type** (SELECT, JOIN, INSERT, etc.)
3. **Click "Generate SQL"**
4. **Modify** the generated query as needed

### For AI Query Generation:
1. **Load a schema** first
2. **Set Claude API key** in Settings
3. **Write clear prompts** in plain English
4. **Be specific** about what you want
5. **Use "Optimize"** button to improve queries

### Query Optimization Tips:
- Use specific column names instead of SELECT *
- Add WHERE clauses to limit results
- Use proper indexes (already included in schemas)
- Use JOINs instead of subqueries when possible
- Test with the "Optimize" AI feature

---

## 📊 Schema Comparison

| Feature | E-commerce | Blog | HR System |
|---------|-----------|------|-----------|
| Tables | 8 | 5 | 8 |
| Complexity | ⭐⭐⭐ | ⭐ | ⭐⭐⭐ |
| Relationships | Complex | Simple | Hierarchical |
| Best For | Learning JOINs | Quick tests | Business logic |
| Use Cases | Sales analysis | Content mgmt | HR operations |

---

## 🎯 Learning Path

1. **Start with:** `sample-schema-simple.sql`
   - Learn basic SELECT and JOIN
   - Understand many-to-many relationships

2. **Progress to:** `sample-schema.sql`
   - Master complex JOINs
   - Practice aggregations
   - Try advanced queries

3. **Master with:** `sample-schema-hr.sql`
   - Self-referencing JOINs
   - Hierarchical queries
   - Business logic

---

## 🔧 Troubleshooting

**Schema not parsing?**
- Ensure Claude API key is set in Settings
- Check that SQL file uses standard PostgreSQL syntax
- Try a simpler schema first

**Queries not generating?**
- Select at least one table
- Check that schema is loaded (green banner)
- For AI: write clear, specific prompts

**Slow performance?**
- Use smaller schemas for testing
- Add WHERE clauses to limit results
- Use the provided indexes

---

## 📚 Additional Resources

### SQL Learning:
- Try all example queries in the schema files
- Modify queries and see the results
- Use AI to explain query results

### Query Building:
- Use visual canvas to understand relationships
- Drag tables to rearrange visual layout
- Click table nodes to see column details

### AI Features:
- Generate queries from natural language
- Optimize existing queries
- Get explanations for complex queries

---

## 🎉 Ready to Start!

1. **Open SQL Query Builder**
2. **Upload** `sample-schema-simple.sql` (easiest)
3. **Try the AI prompt:** *"Show me all published posts with their author names"*
4. **Click "Generate with AI"**
5. **See the magic!** ✨

---

**Happy Querying! 🚀**

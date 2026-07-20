import crypto from "crypto";

function formatReadRow(table, row) {
  if (!row) return row;
  const copy = { ...row };
  
  // Convert boolean ints to real booleans
  if ("has_onboarded" in copy) copy.has_onboarded = copy.has_onboarded === 1;
  if ("is_available" in copy) copy.is_available = copy.is_available === 1;
  if ("is_read" in copy) copy.is_read = copy.is_read === 1;
  if ("acknowledged" in copy) copy.acknowledged = copy.acknowledged === 1;
  
  if (table === "reports" && copy.yolo_detections) {
    try {
      copy.yolo_detections = JSON.parse(copy.yolo_detections);
    } catch (e) {
      copy.yolo_detections = null;
    }
  }
  
  if (table === "notifications" && copy.metadata) {
    try {
      copy.metadata = JSON.parse(copy.metadata);
    } catch (e) {
      copy.metadata = null;
    }
  }
  
  return copy;
}

function formatWriteRow(table, row) {
  if (!row) return row;
  const copy = { ...row };
  
  // Convert booleans to ints
  if ("has_onboarded" in copy) copy.has_onboarded = copy.has_onboarded ? 1 : 0;
  if ("is_available" in copy) copy.is_available = copy.is_available ? 1 : 0;
  if ("is_read" in copy) copy.is_read = copy.is_read ? 1 : 0;
  if ("acknowledged" in copy) copy.acknowledged = copy.acknowledged ? 1 : 0;
  
  if (table === "reports" && copy.yolo_detections !== undefined) {
    copy.yolo_detections = copy.yolo_detections ? JSON.stringify(copy.yolo_detections) : null;
  }
  
  if (table === "notifications" && copy.metadata !== undefined) {
    copy.metadata = copy.metadata ? JSON.stringify(copy.metadata) : null;
  }
  
  return copy;
}

function attachRelations(db, table, records, selectString) {
  if (!records) return records;
  const isArray = Array.isArray(records);
  const data = isArray ? records : [records];

  for (const row of data) {
    // 1. Check for report:reports(...) or report:reports(*)
    if (selectString.includes("report:reports") || selectString.includes("report(*")) {
      if (row.report_id) {
        const report = db.prepare("SELECT * FROM reports WHERE id = ?").get(row.report_id);
        if (report) {
          const formattedReport = formatReadRow("reports", report);
          // Check for nested reporter:profiles(...)
          if (selectString.includes("reporter:profiles")) {
            if (formattedReport.reporter_id) {
              const reporter = db.prepare("SELECT id, full_name, email, phone, avatar_url, role FROM profiles WHERE id = ?").get(formattedReport.reporter_id);
              formattedReport.reporter = formatReadRow("profiles", reporter) || null;
            }
          }
          row.report = formattedReport;
        } else {
          row.report = null;
        }
      }
    }

    // 2. Check for worker:workers(...) or worker:workers(*)
    if (selectString.includes("worker:workers") || selectString.includes("worker(*")) {
      if (row.worker_id) {
        const worker = db.prepare("SELECT * FROM workers WHERE id = ?").get(row.worker_id);
        if (worker) {
          const formattedWorker = formatReadRow("workers", worker);
          // Check for nested profile:profiles(...)
          if (selectString.includes("profile:profiles")) {
            const profile = db.prepare("SELECT id, full_name, email, phone, avatar_url, role FROM profiles WHERE id = ?").get(formattedWorker.id);
            formattedWorker.profile = formatReadRow("profiles", profile) || null;
          }
          row.worker = formattedWorker;
        } else {
          row.worker = null;
        }
      }
    }

    // 3. Check for profile:profiles(...)
    if (selectString.includes("profile:profiles") || selectString.includes("profile(*")) {
      const profileId = row.id || row.worker_id || row.user_id || row.reporter_id;
      if (profileId) {
        const profile = db.prepare("SELECT id, full_name, email, phone, avatar_url, role FROM profiles WHERE id = ?").get(profileId);
        row.profile = formatReadRow("profiles", profile) || null;
      }
    }
  }

  return isArray ? data : data[0];
}

export class QueryBuilder {
  constructor(db, table) {
    this.db = db;
    this.table = table;
    this.selectedColumns = "*";
    this.conditions = [];
    this.orderByField = null;
    this.orderDirection = "ASC";
    this.isSingle = false;
    this.limitVal = null;
    this.method = "select";
    this.payload = null;
  }

  select(columns = "*") {
    if (this.method === "select") {
      this.method = "select";
    }
    this.selectedColumns = columns;
    return this;
  }

  insert(data) {
    this.method = "insert";
    this.payload = data;
    return this;
  }

  update(data) {
    this.method = "update";
    this.payload = data;
    return this;
  }

  upsert(data) {
    this.method = "upsert";
    this.payload = data;
    return this;
  }

  delete() {
    this.method = "delete";
    return this;
  }

  eq(column, value) {
    this.conditions.push({ column, operator: "=", value });
    return this;
  }

  neq(column, value) {
    this.conditions.push({ column, operator: "!=", value });
    return this;
  }

  order(column, options = {}) {
    this.orderByField = column;
    this.orderDirection = options.ascending ? "ASC" : "DESC";
    return this;
  }

  single() {
    this.isSingle = true;
    return this;
  }

  limit(val) {
    this.limitVal = val;
    return this;
  }

  async then(onfulfilled, onrejected) {
    try {
      const res = await this.execute();
      if (onfulfilled) return onfulfilled(res);
      return res;
    } catch (err) {
      if (onrejected) return onrejected(err);
      throw err;
    }
  }

  async execute() {
    if (this.method === "select") {
      let sql = `SELECT * FROM ${this.table}`;
      const params = [];
      
      if (this.conditions.length > 0) {
        const whereClauses = this.conditions.map(c => {
          params.push(c.value);
          return `"${c.column}" ${c.operator} ?`;
        });
        sql += ` WHERE ${whereClauses.join(" AND ")}`;
      }
      
      if (this.orderByField) {
        sql += ` ORDER BY "${this.orderByField}" ${this.orderDirection}`;
      }
      
      if (this.limitVal !== null) {
        sql += ` LIMIT ${this.limitVal}`;
      }
      
      try {
        let rows;
        if (this.isSingle) {
          const row = this.db.prepare(sql).get(params);
          rows = row ? formatReadRow(this.table, row) : null;
        } else {
          rows = this.db.prepare(sql).all(params).map(r => formatReadRow(this.table, r));
        }
        
        if (rows) {
          rows = attachRelations(this.db, this.table, rows, this.selectedColumns);
        }
        
        return { data: rows, error: null };
      } catch (err) {
        console.error(`SQLite select error on ${this.table}:`, err);
        return { data: null, error: err };
      }
    }

    if (this.method === "insert") {
      const isArray = Array.isArray(this.payload);
      const items = isArray ? this.payload : [this.payload];
      const insertedRows = [];
      
      try {
        const needsId = ["profiles", "reports", "tasks", "notifications", "alerts", "model_feedback", "announcements"].includes(this.table);
        
        for (const item of items) {
          const formatted = formatWriteRow(this.table, item);
          if (needsId && !formatted.id) {
            formatted.id = crypto.randomUUID();
          }
          
          const fields = Object.keys(formatted);
          const columns = fields.map(f => `"${f}"`).join(", ");
          const placeholders = fields.map(() => "?").join(", ");
          const sql = `INSERT INTO ${this.table} (${columns}) VALUES (${placeholders})`;
          const values = fields.map(f => formatted[f]);
          
          this.db.prepare(sql).run(values);
          
          let row = null;
          if (formatted.id) {
            row = this.db.prepare(`SELECT * FROM ${this.table} WHERE id = ?`).get(formatted.id);
          } else if (formatted.email) {
            row = this.db.prepare(`SELECT * FROM ${this.table} WHERE email = ?`).get(formatted.email);
          }
          
          if (row) {
            insertedRows.push(formatReadRow(this.table, row));
          }
        }
        
        const returnData = this.isSingle || !isArray ? insertedRows[0] : insertedRows;
        return { data: returnData, error: null };
      } catch (err) {
        console.error(`SQLite insert error on ${this.table}:`, err);
        return { data: null, error: err };
      }
    }

    if (this.method === "update") {
      try {
        const formatted = formatWriteRow(this.table, this.payload);
        const fields = Object.keys(formatted);
        const setClauses = fields.map(f => `"${f}" = ?`).join(", ");
        const params = fields.map(f => formatted[f]);
        
        let sql = `UPDATE ${this.table} SET ${setClauses}`;
        
        if (this.conditions.length > 0) {
          const whereClauses = this.conditions.map(c => {
            params.push(c.value);
            return `"${c.column}" ${c.operator} ?`;
          });
          sql += ` WHERE ${whereClauses.join(" AND ")}`;
        }
        
        this.db.prepare(sql).run(params);
        
        let selectSql = `SELECT * FROM ${this.table}`;
        const selectParams = [];
        if (this.conditions.length > 0) {
          const whereClauses = this.conditions.map(c => {
            selectParams.push(c.value);
            return `"${c.column}" ${c.operator} ?`;
          });
          selectSql += ` WHERE ${whereClauses.join(" AND ")}`;
        }
        
        let rows;
        if (this.isSingle) {
          const row = this.db.prepare(selectSql).get(selectParams);
          rows = row ? formatReadRow(this.table, row) : null;
        } else {
          rows = this.db.prepare(selectSql).all(selectParams).map(r => formatReadRow(this.table, r));
        }
        
        return { data: rows, error: null };
      } catch (err) {
        console.error(`SQLite update error on ${this.table}:`, err);
        return { data: null, error: err };
      }
    }

    if (this.method === "upsert") {
      const isArray = Array.isArray(this.payload);
      const items = isArray ? this.payload : [this.payload];
      const resultRows = [];
      
      try {
        for (const item of items) {
          const formatted = formatWriteRow(this.table, item);
          if (!formatted.id) {
            formatted.id = crypto.randomUUID();
          }
          
          const fields = Object.keys(formatted);
          const columns = fields.map(f => `"${f}"`).join(", ");
          const placeholders = fields.map(() => "?").join(", ");
          
          const sql = `
            INSERT INTO ${this.table} (${columns})
            VALUES (${placeholders})
            ON CONFLICT(id) DO UPDATE SET
            ${fields.filter(f => f !== "id").map(f => `"${f}" = excluded."${f}"`).join(", ")}
          `;
          
          const values = fields.map(f => formatted[f]);
          this.db.prepare(sql).run(values);
          
          const row = this.db.prepare(`SELECT * FROM ${this.table} WHERE id = ?`).get(formatted.id);
          if (row) {
            resultRows.push(formatReadRow(this.table, row));
          }
        }
        const returnData = this.isSingle || !isArray ? resultRows[0] : resultRows;
        return { data: returnData, error: null };
      } catch (err) {
        console.error(`SQLite upsert error on ${this.table}:`, err);
        return { data: null, error: err };
      }
    }

    if (this.method === "delete") {
      let sql = `DELETE FROM ${this.table}`;
      const params = [];
      
      if (this.conditions.length > 0) {
        const whereClauses = this.conditions.map(c => {
          params.push(c.value);
          return `"${c.column}" ${c.operator} ?`;
        });
        sql += ` WHERE ${whereClauses.join(" AND ")}`;
      }
      
      try {
        this.db.prepare(sql).run(params);
        return { data: null, error: null };
      } catch (err) {
        console.error(`SQLite delete error on ${this.table}:`, err);
        return { data: null, error: err };
      }
    }
  }
}

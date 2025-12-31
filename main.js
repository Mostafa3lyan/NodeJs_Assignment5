const express = require("express");
const mysql = require("mysql2");
const app = express();
const port = 3000;

const db = mysql.createConnection({
  host: "localhost",
  user: "root",
  password: "",
  database: "store",
  port: 3306,
});

db.connect((err) => {
  if (err) {
    console.log("failed to connect to database");
    return;
  }
  console.log("database connected successfully");
});

app.listen(port, () => {
  console.log(`server is running at port ${port}`);
});

app.use(express.json());

// part 3

// 2

app.post("/add-category", (req, res) => {
  const query = `ALTER TABLE products ADD COLUMN Category VARCHAR(50)`;

  db.query(query, (err) => {
    if (err) {
      return res.status(500).json({
        message: "Failed to add Category column",
        error: err.message,
      });
    }

    res.status(200).json({
      message: "Category column added successfully",
    });
  });
});

// 3

app.delete("/delete-category", (req, res) => {
  const query = `ALTER TABLE products DROP COLUMN Category`;

  db.query(query, (err) => {
    if (err) {
      return res.status(500).json({
        message: "Failed to delete Category column",
        error: err.message,
      });
    }

    res.status(200).json({
      message: "Category column deleted successfully",
    });
  });
});

// 4

app.patch("/change-contactNum", (req, res) => {
  const query = ` ALTER TABLE suppliers MODIFY ContactNumber VARCHAR(15)`;

  db.query(query, (err) => {
    if (err) {
      return res.status(500).json({
        message: "Cannot change ContactNumber data type",
        error: err.message,
      });
    }

    res.json({
      message: "ContactNumber data type changed successfully",
    });
  });
});

// 5

app.patch("/add-null", (req, res) => {
  const query = `ALTER TABLE products MODIFY ProductName VARCHAR(250) NOT NULL`;

  db.query(query, (err) => {
    if (err) {
      return res.status(500).json({
        message: "Failed to add NOT NULL constraint",
        error: err.message,
      });
    }

    res.json({
      message: "NOT NULL constraint added to ProductName successfully",
    });
  });
});

// 6 a

app.post("/add-supplier", (req, res) => {
  const { supplierName, contactNumber } = req.body;
  const query = `SELECT * FROM suppliers WHERE SupplierName = ?`;
  db.execute(query, [supplierName], (err, data) => {
    if (err) {
      return res.status(500).json({ message: "Server error" });
    }
    if (data?.length) {
      return res.status(409).json({ message: "Supplier already exists" });
    }

    const insertQuery = `INSERT INTO suppliers (SupplierName, ContactNumber) VALUES (?, ?)`;
    db.execute(insertQuery, [supplierName, contactNumber], (err) => {
      if (err) {
        return res.status(500).json({
          message: "Failed to add supplier",
          error: err.message,
        });
      }
      res.status(201).json({
        message: "Supplier added successfully",
      });
    });
  });
});

// 6 b

app.post("/add-products", (req, res) => {
  const products = req.body.products;

  if (!products || !Array.isArray(products) || products.length === 0) {
    return res.status(400).json({ message: "Products array is required" });
  }

  const insertQuery = `INSERT INTO products (ProductName, Price, StockQuantity, P_SupplierID) VALUES ?`;
  const values = products.map((p) => [p.name, p.price, p.stock, p.supplierId]);

  db.query(insertQuery, [values], (err) => {
    if (err)
      return res
        .status(500)
        .json({ message: "Failed to insert products", error: err.message });
    res.status(201).json({ message: "Products added successfully" });
  });
});

// 6 c

app.post("/sell-products", (req, res) => {
  const { quantitySold, productName, saleDate } = req.body;
  const query = `SELECT * FROM products WHERE ProductName = ?`;
  db.execute(query, [productName], (err, data) => {
    if (err) {
      return res.status(500).json({
        message: "internal server error",
        error: err.message,
      });
    }
    if (!data?.length) {
      return res.status(404).json({ message: "product not found", data });
    }

    const productID = data[0].ProductID;
    const insertQuery = `INSERT INTO Sales (QuantitySold,S_ProductID,SaleDate) VALUES (?,?,?)`;
    db.execute(
      insertQuery,
      [quantitySold, productID, saleDate],
      (err, data) => {
        if (err) {
          return res.status(500).json({
            message: "internal server error",
            error: err.message,
          });
        }
        return res.json({ message: "Success, product sold", data });
      }
    );
  });
});

// 7

app.patch("/update-price", (req, res) => {
  const { productName, newPrice } = req.body;

  const query = `UPDATE products SET Price = ? WHERE ProductName = ?`;

  db.execute(query, [newPrice, productName], (err, data) => {
    if (err) return res.status(500).json(err.message);
    if (data?.affectedRows === 0)
      return res.status(404).json({ message: "Product not found", data });

    res.json({ message: "Price updated successfully" });
  });
});

// 8

app.delete("/delete-product", (req, res) => {
  const { productName } = req.body;

  const query = `DELETE FROM products WHERE ProductName = ?`;

  db.execute(query, [productName], (err, result) => {
    if (err) {
      return res.status(500).json(err.message);
    }

    if (result.affectedRows === 0) {
      return res.status(404).json({ message: "Product not found" });
    }

    res.json({ message: "Product deleted successfully" });
  });
});

// 9

app.get("/get-total-sold", (req, res) => {
  const query = `
    SELECT p.ProductName, SUM(s.QuantitySold) AS TotalSold
    FROM products p
    LEFT JOIN sales s ON p.ProductID = s.S_ProductID
    GROUP BY p.ProductName
  `;

  db.query(query, (err, data) => {
    if (err) return res.status(500).json(err.message);
    res.json(data);
  });
});

// 10

app.get("/get-highest-stock", (req, res) => {
  const query = `
    SELECT * FROM products
    ORDER BY StockQuantity DESC
    LIMIT 1
  `;

  db.query(query, (err, data) => {
    if (err) return res.status(500).json(err.message);
    res.json(data[0]);
  });
});

// 11

app.get("/get-suppliers-f", (req, res) => {
  const query = `
    SELECT * FROM suppliers
    WHERE SupplierName LIKE 'F%'
  `;

  db.query(query, (err, data) => {
    if (err) return res.status(500).json(err.message);
    res.json(data);
  });
});

// 12

app.get("/get-never-sold", (req, res) => {
  const query = `
    SELECT p.ProductName
    FROM products p
    LEFT JOIN sales s ON p.ProductID = s.S_ProductID
    WHERE s.S_ProductID IS NULL
  `;

  db.query(query, (err, data) => {
    if (err) return res.status(500).json(err.message);
    res.json(data);
  });
});

// 13

app.get("/get-sales-details", (req, res) => {
  const query = `
    SELECT p.ProductName, s.QuantitySold, s.SaleDate
    FROM sales s
    JOIN products p ON s.S_ProductID = p.ProductID
  `;

  db.query(query, (err, data) => {
    if (err) return res.status(500).json(err.message);
    res.json(data);
  });
});

// 14

// CREATE USER 'store_manager'@'localhost' IDENTIFIED BY 'password';

// GRANT SELECT, INSERT, UPDATE
// ON store.*
// TO 'store_manager'@'localhost';

// 15

// REVOKE UPDATE
// ON store.*
// FROM 'store_manager'@'localhost';

// 16

// GRANT DELETE
// ON store.Sales
// TO 'store_manager'@'localhost';

// const express = require("express");
// const cors = require("cors");
// const fetch = require("node-fetch");
// const uuid = require("uuid");
// const bcrypt = require("bcryptjs");
// const jwt = require("jsonwebtoken");

// const app = express();


// const corsOptions = {
//   origin: "https://bookstore-website-frontend.vercel.app",
//   methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
//   allowedHeaders: ["Content-Type", "Authorization"],
//   credentials: true,
// };

// app.use(cors(corsOptions));
// app.options("*", cors(corsOptions));



// app.use(express.json());
// const path = require("path");

// const dbPath = path.join(__dirname, "login.db");
// const { open } = require("sqlite");
// const sqlite3 = require("sqlite3");
// let db = null;

// const initializeDbAndServer = async () => {
//   try {
//     db = await open({
//       filename: dbPath,
//       driver: sqlite3.Database,
//     });

//   } catch (e) {
//     console.log(`db error: ${e.message}`);
//     process.exit(1);
//   }
// };

// initializeDbAndServer();

// const authenticateToken = (request, response, next) => {
//   let jwtToken;
//   const authHeader = request.headers["authorization"];
//   if (authHeader !== undefined) {
//     jwtToken = authHeader.split(" ")[1];
//   }
//   if (jwtToken === undefined) {
//     response.status(401);
//     response.send("Invalid JWT Token");
//   } else {
//     jwt.verify(jwtToken, "MY_SECRET_KEY", async (error, payload) => {
//       if (error) {
//         response.status(401);
//         response.send("Invalid JWT Token");
//       } 
//       // else {
//         request.name = payload.username;
//         next();
//       // }
//     });
//   }
// };

// // USER DETAILS WHILE PLACING ORDER
// app.post("/users", authenticateToken, async (request, response) => {
//   const { name, address, email, phone } = request.body;

//   // Validate the received data
//   if (!name || !address || !email || !phone) {
//     return response.status(400).json({ error: "All fields are required" });
//   }

//   const selectUserQuery = `SELECT * FROM users WHERE email='${email}'`;
//   const dbUser = await db.get(selectUserQuery);

//   if (dbUser === undefined) {
//     const userId = uuid.v4();
//     const sql = `INSERT INTO users(id,name,address,email,phone) VALUES(
//     '${userId}',
//     '${name}',
//     '${address}',
//     '${email}',
//     '${phone}'
//     )`;
//     await db.run(sql);
//     response.status(200).json({ message: "User created successfully" });
//   } else {
//     return response.status(400).json({ error: "User already exists" });
//   }
// });

// //USER REGISTRATION
// app.post("/register", async (request, response) => {
//   const { username, password } = request.body;

//   const selectUserQuery = `SELECT * FROM user_registration WHERE username='${username}'`;
//   const dbUser = await db.get(selectUserQuery);
//   if (dbUser === undefined) {
//     const hashedPassword = await bcrypt.hash(password, 10);
//     const userId = uuid.v4();

//     const query = `INSERT INTO user_registration(id,username,password) VALUES(
//   '${userId}',
//   '${username}',
//   '${hashedPassword}'
//   ) `;
//     await db.run(query);
//     response.status(200).json({ message: "User created successfully" });
//   } else {
//     return response.status(400).json({ error: "User already exists" });
//   }
// });

// // USER LOGIN API
// app.post("/login", async (request, response) => {
//   const { username, password } = request.body;

//   const selectUserQuery = `SELECT * FROM user_registration WHERE username='${username}'`;
//   const dbUser = await db.get(selectUserQuery);

//   if (dbUser === undefined) {
//     return response.status(400).json({ error_msg: "Invalid username" });
//   } else {
//     const isPasswordMatched = await bcrypt.compare(password, dbUser.password);
//     if (isPasswordMatched === true) {
//       const payload = {
//         username: username,
//       };
//       const jwtToken = jwt.sign(payload, "MY_SECRET_KEY");
//       response.status(200).json({ jwtToken });
//     } else {
//       return response.status(400).json({ error_msg: "Invalid password" });
//     }
//   }
// });

// module.exports = app;

const express = require("express");
const cors = require("cors");
const uuid = require("uuid");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const path = require("path");
const { open } = require("sqlite");
const sqlite3 = require("sqlite3");

const JWT_SECRET = process.env.JWT_SECRET || "MY_SECRET_KEY";

const app = express();

const corsOptions = {
  origin: "https://bookstore-website-frontend.vercel.app/login",
  methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
  allowedHeaders: ["Content-Type", "Authorization"],
  credentials: true,
};

app.use(cors(corsOptions)); // also handles preflight OPTIONS requests
app.use(express.json());

const dbPath = path.join(__dirname, "login.db");
let db = null;

const dbReady = (async () => {
  try {
    db = await open({
      filename: dbPath,
      driver: sqlite3.Database,
    });
  } catch (e) {
    console.log(`db error: ${e.message}`);
    process.exit(1);
  }
})();

// Make sure DB is initialized before handling any request
app.use(async (request, response, next) => {
  await dbReady;
  next();
});

const authenticateToken = (request, response, next) => {
  let jwtToken;
  const authHeader = request.headers["authorization"];
  if (authHeader !== undefined) {
    jwtToken = authHeader.split(" ")[1];
  }
  if (jwtToken === undefined) {
    return response.status(401).send("Invalid JWT Token");
  }
  jwt.verify(jwtToken, JWT_SECRET, (error, payload) => {
    if (error) {
      return response.status(401).send("Invalid JWT Token");
    }
    request.name = payload.username;
    next();
  });
};

// USER DETAILS WHILE PLACING ORDER
app.post("/users", authenticateToken, async (request, response) => {
  try {
    const { name, address, email, phone } = request.body;

    if (!name || !address || !email || !phone) {
      return response.status(400).json({ error: "All fields are required" });
    }

    const dbUser = await db.get("SELECT * FROM users WHERE email = ?", [email]);

    if (dbUser === undefined) {
      const userId = uuid.v4();
      await db.run(
        "INSERT INTO users(id,name,address,email,phone) VALUES(?,?,?,?,?)",
        [userId, name, address, email, phone]
      );
      return response.status(200).json({ message: "User created successfully" });
    } else {
      return response.status(400).json({ error: "User already exists" });
    }
  } catch (e) {
    console.log(e.message);
    return response.status(500).json({ error: "Internal server error" });
  }
});

// USER REGISTRATION
app.post("/register", async (request, response) => {
  try {
    const { username, password } = request.body;

    if (!username || !password) {
      return response.status(400).json({ error: "Username and password are required" });
    }

    const dbUser = await db.get(
      "SELECT * FROM user_registration WHERE username = ?",
      [username]
    );
    if (dbUser === undefined) {
      const hashedPassword = await bcrypt.hash(password, 10);
      const userId = uuid.v4();
      await db.run(
        "INSERT INTO user_registration(id,username,password) VALUES(?,?,?)",
        [userId, username, hashedPassword]
      );
      return response.status(200).json({ message: "User created successfully" });
    } else {
      return response.status(400).json({ error: "User already exists" });
    }
  } catch (e) {
    console.log(e.message);
    return response.status(500).json({ error: "Internal server error" });
  }
});

// USER LOGIN API
app.post("/login", async (request, response) => {
  try {
    const { username, password } = request.body;

    if (!username || !password) {
      return response.status(400).json({ error_msg: "Username and password are required" });
    }

    const dbUser = await db.get(
      "SELECT * FROM user_registration WHERE username = ?",
      [username]
    );

    if (dbUser === undefined) {
      return response.status(400).json({ error_msg: "Invalid credentials" });
    }
    const isPasswordMatched = await bcrypt.compare(password, dbUser.password);
    if (isPasswordMatched === true) {
      const jwtToken = jwt.sign({ username }, JWT_SECRET, { expiresIn: "1h" });
      return response.status(200).json({ jwtToken });
    } else {
      return response.status(400).json({ error_msg: "Invalid credentials" });
    }
  } catch (e) {
    console.log(e.message);
    return response.status(500).json({ error_msg: "Internal server error" });
  }
});

// Uncomment for a regular (non-serverless) server:
// app.listen(3005, () => console.log("server is running on http://localhost:3005"));

module.exports = app;

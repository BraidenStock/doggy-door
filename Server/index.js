const express = require('express');
const mysql = require('mysql2');
const path = require('path');

const app = express();
const port = process.env.PORT || 3000;

app.use(express.urlencoded({ extended: true }));
app.use(express.json());

// Stylesheet / static files (only the public folder is exposed)
app.use(express.static(path.join(__dirname, '..', 'public')));

// Credentials come from environment variables (set these in Render > Environment)
const connection = mysql.createPool({
    host: "student-databases.cvode4s4cwrc.us-west-2.rds.amazonaws.com",
    user: "BRAIDENSTOCK",
    password: "ocxtnMiNdpmigzx5if2GipGJrXT8EGqgOri",
    database: "BRAIDENSTOCK"
});

// ---------------- HOME ----------------
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, '..', 'public', 'index.html'));
});

// ---------------- INSERT ----------------
app.post('/insert', (req, res) => {

    const { memeName, memeUrl, rating, genreId, dateAdded, isFavorite } = req.body;

    const errors = [];

    if (!memeName || memeName.trim().length < 1)
        errors.push("Meme name required");

    try { new URL(memeUrl); }
    catch { errors.push("Valid URL required"); }

    const ratingNum = parseInt(rating);
    if (isNaN(ratingNum) || ratingNum < 1 || ratingNum > 10)
        errors.push("Rating must be 1-10");

    const genreNum = parseInt(genreId);
    if (isNaN(genreNum))
        errors.push("Genre required");

    if (!dateAdded)
        errors.push("Date required");

    if (errors.length > 0)
        return res.status(400).json({ errors });

    const sql = `
        INSERT INTO memes_table
        (meme_name, url, rating, genre_id, date_added, is_favorite)
        VALUES (?, ?, ?, ?, ?, ?)
    `;

    const values = [
        memeName,
        memeUrl,
        ratingNum,
        genreNum,
        dateAdded,
        isFavorite === "true" ? 1 : 0
    ];

    connection.query(sql, values, (err) => {
        if (err) {
            console.log(err);
            return res.status(500).json({ message: "Database error" });
        }
        res.json({ message: "Insert successful" });
    });
});

// ---------------- GET + FILTER ----------------
app.get('/memes', (req, res) => {

    let sql = `
        SELECT memes_table.*, genres.genre_name
        FROM memes_table
        LEFT JOIN genres
        ON memes_table.genre_id = genres.genre_id
        WHERE 1=1
    `;

    let params = [];

    if (req.query.memeName) {
        sql += " AND meme_name LIKE ?";
        params.push(`%${req.query.memeName}%`);
    }

    if (req.query.genre) {
        sql += " AND memes_table.genre_id = ?";
        params.push(req.query.genre);
    }

    if (req.query.rating) {
        sql += " AND rating = ?";
        params.push(req.query.rating);
    }

    if (req.query.isFavorite) {
        sql += " AND is_favorite = 1";
    }

    // ---------------- SAFE ORDER BY ----------------
    const sortMap = {
        meme_name: "meme_name",
        rating: "rating",
        date_added: "date_added"
    };

    const sortBy = sortMap[req.query.sortBy];
    const sortDir = req.query.sortDir === "DESC" ? "DESC" : "ASC";

    if (sortBy) {
        sql += ` ORDER BY ${sortBy} ${sortDir}`;
    }

    // ---------------- SAFE LIMIT ----------------
    const limit = parseInt(req.query.limit);
    if (!isNaN(limit) && limit > 0 && limit <= 100) {
        sql += " LIMIT ?";
        params.push(limit);
    }

    connection.query(sql, params, (err, results) => {
        if (err) {
            console.log(err);
            return res.status(500).json({ message: "Database error" });
        }

        res.json({ data: results });
    });
});

app.listen(port, () => {
    console.log(`Server running on port ${port}`);
});
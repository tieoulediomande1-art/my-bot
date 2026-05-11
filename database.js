const Database = require('better-sqlite3');
const path = require('path');
const fs = require('fs');

class BotDatabase {
    constructor(dbPath = './database/bot.db') {
        // Créer le dossier database s'il n'existe pas
        const dir = path.dirname(dbPath);
        if (!fs.existsSync(dir)) {
            fs.mkdirSync(dir, { recursive: true });
        }

        this.db = new Database(dbPath);
        this.initTables();
        console.log('✅ Base de données initialisée');
    }

    initTables() {
        // Table utilisateurs
        this.db.exec(`
            CREATE TABLE IF NOT EXISTS users (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                phone TEXT UNIQUE NOT NULL,
                name TEXT,
                points INTEGER DEFAULT 0,
                level INTEGER DEFAULT 1,
                is_banned INTEGER DEFAULT 0,
                warnings INTEGER DEFAULT 0,
                created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                last_seen DATETIME DEFAULT CURRENT_TIMESTAMP
            )
        `);

        // Table messages
        this.db.exec(`
            CREATE TABLE IF NOT EXISTS messages (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                user_phone TEXT NOT NULL,
                message TEXT,
                command TEXT,
                chat_id TEXT,
                is_group INTEGER DEFAULT 0,
                created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (user_phone) REFERENCES users(phone)
            )
        `);

        // Table notes
        this.db.exec(`
            CREATE TABLE IF NOT EXISTS notes (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                user_phone TEXT NOT NULL,
                content TEXT NOT NULL,
                created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (user_phone) REFERENCES users(phone)
            )
        `);

        // Table todos
        this.db.exec(`
            CREATE TABLE IF NOT EXISTS todos (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                user_phone TEXT NOT NULL,
                task TEXT NOT NULL,
                done INTEGER DEFAULT 0,
                priority INTEGER DEFAULT 1,
                created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                completed_at DATETIME,
                FOREIGN KEY (user_phone) REFERENCES users(phone)
            )
        `);

        // Table rappels
        this.db.exec(`
            CREATE TABLE IF NOT EXISTS reminders (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                user_phone TEXT NOT NULL,
                message TEXT NOT NULL,
                remind_at DATETIME NOT NULL,
                sent INTEGER DEFAULT 0,
                created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (user_phone) REFERENCES users(phone)
            )
        `);

        // Table groupes
        this.db.exec(`
            CREATE TABLE IF NOT EXISTS groups (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                chat_id TEXT UNIQUE NOT NULL,
                name TEXT,
                welcome_enabled INTEGER DEFAULT 1,
                antilink_enabled INTEGER DEFAULT 0,
                antispam_enabled INTEGER DEFAULT 0,
                created_at DATETIME DEFAULT CURRENT_TIMESTAMP
            )
        `);

        // Table commandes (statistiques)
        this.db.exec(`
            CREATE TABLE IF NOT EXISTS command_stats (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                command TEXT NOT NULL,
                user_phone TEXT NOT NULL,
                success INTEGER DEFAULT 1,
                execution_time INTEGER,
                created_at DATETIME DEFAULT CURRENT_TIMESTAMP
            )
        `);

        // Table admins
        this.db.exec(`
            CREATE TABLE IF NOT EXISTS admins (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                phone TEXT UNIQUE NOT NULL,
                level INTEGER DEFAULT 1,
                created_at DATETIME DEFAULT CURRENT_TIMESTAMP
            )
        `);

        // Table mots filtrés
        this.db.exec(`
            CREATE TABLE IF NOT EXISTS filtered_words (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                word TEXT UNIQUE NOT NULL,
                action TEXT DEFAULT 'warn',
                created_at DATETIME DEFAULT CURRENT_TIMESTAMP
            )
        `);
    }

    // === MÉTHODES UTILISATEURS ===
    
    getUser(phone) {
        return this.db.prepare('SELECT * FROM users WHERE phone = ?').get(phone);
    }

    createUser(phone, name = 'Utilisateur') {
        const stmt = this.db.prepare('INSERT OR IGNORE INTO users (phone, name) VALUES (?, ?)');
        stmt.run(phone, name);
        return this.getUser(phone);
    }

    updateUserPoints(phone, points) {
        const stmt = this.db.prepare('UPDATE users SET points = points + ? WHERE phone = ?');
        stmt.run(points, phone);
    }

    getUserPoints(phone) {
        const user = this.getUser(phone);
        return user ? user.points : 0;
    }

    getLeaderboard(limit = 10) {
        return this.db.prepare('SELECT phone, name, points, level FROM users ORDER BY points DESC LIMIT ?').all(limit);
    }

    banUser(phone) {
        const stmt = this.db.prepare('UPDATE users SET is_banned = 1 WHERE phone = ?');
        stmt.run(phone);
    }

    unbanUser(phone) {
        const stmt = this.db.prepare('UPDATE users SET is_banned = 0 WHERE phone = ?');
        stmt.run(phone);
    }

    warnUser(phone) {
        const stmt = this.db.prepare('UPDATE users SET warnings = warnings + 1 WHERE phone = ?');
        stmt.run(phone);
        const user = this.getUser(phone);
        return user ? user.warnings : 0;
    }

    // === MÉTHODES NOTES ===

    addNote(phone, content) {
        const stmt = this.db.prepare('INSERT INTO notes (user_phone, content) VALUES (?, ?)');
        return stmt.run(phone, content);
    }

    getNotes(phone) {
        return this.db.prepare('SELECT * FROM notes WHERE user_phone = ? ORDER BY created_at DESC').all(phone);
    }

    deleteNote(id, phone) {
        const stmt = this.db.prepare('DELETE FROM notes WHERE id = ? AND user_phone = ?');
        return stmt.run(id, phone);
    }

    clearNotes(phone) {
        const stmt = this.db.prepare('DELETE FROM notes WHERE user_phone = ?');
        return stmt.run(phone);
    }

    // === MÉTHODES TODOS ===

    addTodo(phone, task, priority = 1) {
        const stmt = this.db.prepare('INSERT INTO todos (user_phone, task, priority) VALUES (?, ?, ?)');
        return stmt.run(phone, task, priority);
    }

    getTodos(phone) {
        return this.db.prepare('SELECT * FROM todos WHERE user_phone = ? ORDER BY priority DESC, created_at ASC').all(phone);
    }

    completeTodo(id, phone) {
        const stmt = this.db.prepare('UPDATE todos SET done = 1, completed_at = CURRENT_TIMESTAMP WHERE id = ? AND user_phone = ?');
        return stmt.run(id, phone);
    }

    deleteTodo(id, phone) {
        const stmt = this.db.prepare('DELETE FROM todos WHERE id = ? AND user_phone = ?');
        return stmt.run(id, phone);
    }

    clearTodos(phone) {
        const stmt = this.db.prepare('DELETE FROM todos WHERE user_phone = ?');
        return stmt.run(phone);
    }

    // === MÉTHODES RAPPELS ===

    addReminder(phone, message, remindAt) {
        const stmt = this.db.prepare('INSERT INTO reminders (user_phone, message, remind_at) VALUES (?, ?, ?)');
        return stmt.run(phone, message, remindAt);
    }

    getPendingReminders() {
        return this.db.prepare('SELECT * FROM reminders WHERE sent = 0 AND remind_at <= CURRENT_TIMESTAMP').all();
    }

    markReminderAsSent(id) {
        const stmt = this.db.prepare('UPDATE reminders SET sent = 1 WHERE id = ?');
        return stmt.run(id);
    }

    // === MÉTHODES GROUPES ===

    getGroup(chatId) {
        return this.db.prepare('SELECT * FROM groups WHERE chat_id = ?').get(chatId);
    }

    createGroup(chatId, name) {
        const stmt = this.db.prepare('INSERT OR IGNORE INTO groups (chat_id, name) VALUES (?, ?)');
        stmt.run(chatId, name);
        return this.getGroup(chatId);
    }

    updateGroupSettings(chatId, settings) {
        const { welcome_enabled, antilink_enabled, antispam_enabled } = settings;
        const stmt = this.db.prepare(`
            UPDATE groups SET 
                welcome_enabled = COALESCE(?, welcome_enabled),
                antilink_enabled = COALESCE(?, antilink_enabled),
                antispam_enabled = COALESCE(?, antispam_enabled)
            WHERE chat_id = ?
        `);
        return stmt.run(welcome_enabled, antilink_enabled, antispam_enabled, chatId);
    }

    // === MÉTHODES STATISTIQUES ===

    logCommand(command, phone, success = true, executionTime = 0) {
        const stmt = this.db.prepare('INSERT INTO command_stats (command, user_phone, success, execution_time) VALUES (?, ?, ?, ?)');
        return stmt.run(command, phone, success ? 1 : 0, executionTime);
    }

    getCommandStats() {
        return this.db.prepare(`
            SELECT command, COUNT(*) as count, AVG(execution_time) as avg_time
            FROM command_stats
            GROUP BY command
            ORDER BY count DESC
            LIMIT 20
        `).all();
    }

    getTotalUsers() {
        return this.db.prepare('SELECT COUNT(*) as count FROM users').get().count;
    }

    getTotalMessages() {
        return this.db.prepare('SELECT COUNT(*) as count FROM messages').get().count;
    }

    getActiveUsersToday() {
        return this.db.prepare(`
            SELECT COUNT(DISTINCT user_phone) as count 
            FROM messages 
            WHERE DATE(created_at) = DATE('now')
        `).get().count;
    }

    // === MÉTHODES ADMINS ===

    isAdmin(phone) {
        const admin = this.db.prepare('SELECT * FROM admins WHERE phone = ?').get(phone);
        return admin !== undefined;
    }

    addAdmin(phone, level = 1) {
        const stmt = this.db.prepare('INSERT OR IGNORE INTO admins (phone, level) VALUES (?, ?)');
        return stmt.run(phone, level);
    }

    removeAdmin(phone) {
        const stmt = this.db.prepare('DELETE FROM admins WHERE phone = ?');
        return stmt.run(phone);
    }

    getAdmins() {
        return this.db.prepare('SELECT * FROM admins ORDER BY level DESC').all();
    }

    // === MÉTHODES FILTRAGE ===

    addFilteredWord(word, action = 'warn') {
        const stmt = this.db.prepare('INSERT OR IGNORE INTO filtered_words (word, action) VALUES (?, ?)');
        return stmt.run(word.toLowerCase(), action);
    }

    removeFilteredWord(word) {
        const stmt = this.db.prepare('DELETE FROM filtered_words WHERE word = ?');
        return stmt.run(word.toLowerCase());
    }

    getFilteredWords() {
        return this.db.prepare('SELECT * FROM filtered_words').all();
    }

    checkFilteredWords(text) {
        const words = this.getFilteredWords();
        const lowerText = text.toLowerCase();
        
        for (const filtered of words) {
            if (lowerText.includes(filtered.word)) {
                return { found: true, word: filtered.word, action: filtered.action };
            }
        }
        
        return { found: false };
    }

    // === MÉTHODES UTILITAIRES ===

    close() {
        this.db.close();
    }

    vacuum() {
        this.db.exec('VACUUM');
    }
}

module.exports = BotDatabase;

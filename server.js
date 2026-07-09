const express = require('express');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// Vercel has a read-only filesystem, except for the '/tmp' directory.
const DB_PATH = process.env.VERCEL
  ? path.join('/tmp', 'db.json')
  : path.join(__dirname, 'data', 'db.json');

// Ensure database directory and file exist with seed data
function initDatabase() {
  const dataDir = path.dirname(DB_PATH);
  if (!fs.existsSync(dataDir)) {
    fs.mkdirSync(dataDir, { recursive: true });
  }

  if (!fs.existsSync(DB_PATH)) {
    const today = new Date();
    const todayISO = today.toISOString().slice(0, 10);

    const addDays = (iso, n) => {
      const d = new Date(iso);
      d.setDate(d.getDate() + n);
      return d.toISOString().slice(0, 10);
    };

    const uid = () => Math.random().toString(36).slice(2, 10);

    const book1Id = uid();
    const book2Id = uid();
    const book3Id = uid();

    const initialBooks = [
      { id: book1Id, isbn: '9780141439600', title: 'Pride and Prejudice', author: 'Jane Austen', cover: '', copies: 2, available: 1, shelf: 'Fiction — A' },
      { id: book2Id, isbn: '9780451524935', title: '1984', author: 'George Orwell', cover: '', copies: 3, available: 3, shelf: 'Fiction — O' },
      { id: book3Id, isbn: '9788172234981', title: 'The God of Small Things', author: 'Arundhati Roy', cover: '', copies: 1, available: 0, shelf: 'Fiction — R' }
    ];

    const initialIssues = [
      {
        id: uid(),
        bookId: book1Id,
        title: 'Pride and Prejudice',
        author: 'Jane Austen',
        memberName: 'Priya Shah',
        memberEmail: 'priya.shah@example.com',
        issueDate: addDays(todayISO, -5),
        dueDate: addDays(todayISO, 9),
        returnDate: null,
        fine: 0,
        finePaid: false
      },
      {
        id: uid(),
        bookId: book3Id,
        title: 'The God of Small Things',
        author: 'Arundhati Roy',
        memberName: 'Ravi Kumar',
        memberEmail: 'ravi.kumar@example.com',
        issueDate: addDays(todayISO, -20),
        dueDate: addDays(todayISO, -6),
        returnDate: null,
        fine: 0,
        finePaid: false
      }
    ];

    const initialSettings = {
      libraryName: "Riverside Community Library",
      fineRate: 5,
      loanDays: 14
    };

    const db = {
      books: initialBooks,
      issues: initialIssues,
      settings: initialSettings
    };

    fs.writeFileSync(DB_PATH, JSON.stringify(db, null, 2), 'utf8');
  }
}

initDatabase();

// DB Helper functions
function readDB() {
  try {
    const data = fs.readFileSync(DB_PATH, 'utf8');
    return JSON.parse(data);
  } catch (err) {
    return { books: [], issues: [], settings: {} };
  }
}

function writeDB(data) {
  fs.writeFileSync(DB_PATH, JSON.stringify(data, null, 2), 'utf8');
}

// API Endpoints

// Get full state
app.get('/api/state', (req, res) => {
  res.json(readDB());
});

// Update settings
app.post('/api/settings', (req, res) => {
  const db = readDB();
  const { libraryName, fineRate, loanDays } = req.body;
  
  db.settings = {
    libraryName: libraryName || db.settings.libraryName,
    fineRate: Math.max(0, parseFloat(fineRate || 0)),
    loanDays: Math.max(1, parseInt(loanDays || 14, 10))
  };
  
  writeDB(db);
  res.json({ success: true, settings: db.settings });
});

// Add a book
app.post('/api/books', (req, res) => {
  const db = readDB();
  const { isbn, title, author, copies, shelf } = req.body;
  
  if (!title) {
    return res.status(400).json({ error: 'Title is required' });
  }
  
  const numCopies = Math.max(1, parseInt(copies || 1, 10));
  const newBook = {
    id: Math.random().toString(36).slice(2, 10),
    isbn: isbn || '—',
    title,
    author: author || 'Unknown author',
    cover: '',
    copies: numCopies,
    available: numCopies,
    shelf: shelf || '—'
  };
  
  db.books.push(newBook);
  writeDB(db);
  res.json({ success: true, book: newBook });
});

// Delete a book
app.delete('/api/books/:id', (req, res) => {
  const db = readDB();
  const bookId = req.params.id;
  
  // Check if book has any active (unreturned) issues
  const hasActiveIssues = db.issues.some(i => i.bookId === bookId && !i.returnDate);
  if (hasActiveIssues) {
    return res.status(400).json({ error: 'Book has active checkouts and cannot be deleted' });
  }
  
  db.books = db.books.filter(b => b.id !== bookId);
  writeDB(db);
  res.json({ success: true });
});

// Issue a book
app.post('/api/issues', (req, res) => {
  const db = readDB();
  const { bookId, memberName, memberEmail, issueDate, dueDate } = req.body;
  
  const book = db.books.find(b => b.id === bookId);
  if (!book) {
    return res.status(404).json({ error: 'Book not found' });
  }
  if (book.available < 1) {
    return res.status(400).json({ error: 'No copies available' });
  }
  if (!memberName) {
    return res.status(400).json({ error: 'Borrower name is required' });
  }
  if (!memberEmail) {
    return res.status(400).json({ error: 'Borrower email is required' });
  }

  const today = new Date().toISOString().slice(0, 10);
  const finalIssueDate = issueDate || today;
  const finalDueDate = dueDate || new Date(new Date(finalIssueDate).getTime() + db.settings.loanDays * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);

  book.available -= 1;
  const newIssue = {
    id: Math.random().toString(36).slice(2, 10),
    bookId: book.id,
    title: book.title,
    author: book.author,
    memberName,
    memberEmail,
    issueDate: finalIssueDate,
    dueDate: finalDueDate,
    returnDate: null,
    fine: 0,
    finePaid: false
  };

  db.issues.push(newIssue);
  writeDB(db);
  res.json({ success: true, issue: newIssue });
});

// Return a book
app.post('/api/issues/:id/return', (req, res) => {
  const db = readDB();
  const issueId = req.params.id;
  const issue = db.issues.find(i => i.id === issueId);
  
  if (!issue) {
    return res.status(404).json({ error: 'Issue record not found' });
  }
  if (issue.returnDate) {
    return res.status(400).json({ error: 'Book already returned' });
  }

  const book = db.books.find(b => b.id === issue.bookId);
  const returnDate = new Date().toISOString().slice(0, 10);
  
  // Calculate late days and fine
  const daysBetween = (a, b) => Math.round((new Date(b) - new Date(a)) / 86400000);
  const lateDays = Math.max(0, daysBetween(issue.dueDate, returnDate));
  const fine = +(lateDays * db.settings.fineRate).toFixed(2);

  issue.returnDate = returnDate;
  issue.fine = fine;

  if (book) {
    book.available = Math.min(book.copies, book.available + 1);
  }

  writeDB(db);
  res.json({ success: true, issue });
});

// Toggle fine paid
app.post('/api/issues/:id/toggle-paid', (req, res) => {
  const db = readDB();
  const issueId = req.params.id;
  const issue = db.issues.find(i => i.id === issueId);
  
  if (!issue) {
    return res.status(404).json({ error: 'Issue record not found' });
  }

  issue.finePaid = !issue.finePaid;
  writeDB(db);
  res.json({ success: true, issue });
});

// Reset database
app.post('/api/reset', (req, res) => {
  try {
    if (fs.existsSync(DB_PATH)) {
      fs.unlinkSync(DB_PATH);
    }
    initDatabase();
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: 'Failed to reset database' });
  }
});

// Only listen to the port when run directly (local environment)
if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`Server is running at http://localhost:${PORT}`);
  });
}

// Export app for Vercel serverless integration
module.exports = app;

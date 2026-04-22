import { useState, useEffect } from 'react';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import API_BASE_URL from '../config';

const CATEGORIES = ['All', 'Food', 'Travel', 'Bills', 'Shopping', 'Entertainment', 'Health', 'Education', 'Other'];

const CATEGORY_ICONS = {
  Food: '🍔', Travel: '✈️', Bills: '📄', Shopping: '🛍️',
  Entertainment: '🎬', Health: '💊', Education: '📚', Other: '📦', All: '📊'
};

export default function Dashboard() {
  const { user, token, logout } = useAuth();
  const navigate = useNavigate();

  const [expenses, setExpenses] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [showForm, setShowForm] = useState(false);
  const [formLoading, setFormLoading] = useState(false);

  const [form, setForm] = useState({
    title: '', amount: '', category: 'Food',
    date: new Date().toISOString().split('T')[0], notes: ''
  });

  const authHeaders = { headers: { Authorization: `Bearer ${token}` } };

  const fetchExpenses = async (category = selectedCategory) => {
    setLoading(true);
    try {
      const params = category !== 'All' ? `?category=${category}` : '';
      const res = await axios.get(`${API_BASE_URL}/expenses${params}`, authHeaders);
      setExpenses(res.data.expenses);
      setTotal(res.data.total);
    } catch (err) {
      setError('Failed to fetch expenses.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchExpenses(); }, []);

  const handleCategoryFilter = (cat) => {
    setSelectedCategory(cat);
    fetchExpenses(cat);
  };

  const handleFormChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleAddExpense = async (e) => {
    e.preventDefault();
    setFormLoading(true);
    setError('');
    try {
      await axios.post(`${API_BASE_URL}/expense`, form, authHeaders);
      setSuccess('Expense added successfully!');
      setForm({ title: '', amount: '', category: 'Food', date: new Date().toISOString().split('T')[0], notes: '' });
      setShowForm(false);
      fetchExpenses(selectedCategory);
      setTimeout(() => setSuccess(''), 3000);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to add expense.');
    } finally {
      setFormLoading(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this expense?')) return;
    try {
      await axios.delete(`${API_BASE_URL}/expense/${id}`, authHeaders);
      setSuccess('Expense deleted!');
      fetchExpenses(selectedCategory);
      setTimeout(() => setSuccess(''), 3000);
    } catch {
      setError('Failed to delete expense.');
    }
  };

  const handleLogout = () => { logout(); navigate('/login'); };

  const categoryTotals = expenses.reduce((acc, exp) => {
    acc[exp.category] = (acc[exp.category] || 0) + exp.amount;
    return acc;
  }, {});

  return (
    <div className="dashboard">
      <nav className="navbar">
        <div className="nav-brand">
          <span className="nav-icon">💰</span>
          <span>ExpenseTracker</span>
        </div>
        <div className="nav-user">
          <span className="user-greeting">Hello, {user?.name} 👋</span>
          <button className="btn-logout" onClick={handleLogout}>Logout</button>
        </div>
      </nav>

      <div className="dashboard-content">
        {error && <div className="alert alert-error">{error} <button onClick={() => setError('')}>✕</button></div>}
        {success && <div className="alert alert-success">{success}</div>}

        <div className="stats-grid">
          <div className="stat-card stat-total">
            <div className="stat-label">Total Expenses</div>
            <div className="stat-value">₹{total.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</div>
            <div className="stat-sub">{expenses.length} transactions</div>
          </div>
          {Object.entries(categoryTotals).slice(0, 3).map(([cat, amt]) => (
            <div key={cat} className="stat-card">
              <div className="stat-label">{CATEGORY_ICONS[cat]} {cat}</div>
              <div className="stat-value">₹{amt.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</div>
            </div>
          ))}
        </div>

        <div className="section-header">
          <h2>Your Expenses</h2>
          <button className="btn-primary" onClick={() => setShowForm(!showForm)}>
            {showForm ? '✕ Cancel' : '+ Add Expense'}
          </button>
        </div>

        {showForm && (
          <div className="expense-form-card">
            <h3>Add New Expense</h3>
            <form onSubmit={handleAddExpense} className="expense-form">
              <div className="form-row">
                <div className="form-group">
                  <label>Title</label>
                  <input type="text" name="title" placeholder="e.g. Lunch at cafe" value={form.title} onChange={handleFormChange} required />
                </div>
                <div className="form-group">
                  <label>Amount (₹)</label>
                  <input type="number" name="amount" placeholder="0.00" value={form.amount} onChange={handleFormChange} required min="0" step="0.01" />
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label>Category</label>
                  <select name="category" value={form.category} onChange={handleFormChange}>
                    {CATEGORIES.filter(c => c !== 'All').map(cat => (
                      <option key={cat} value={cat}>{CATEGORY_ICONS[cat]} {cat}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label>Date</label>
                  <input type="date" name="date" value={form.date} onChange={handleFormChange} required />
                </div>
              </div>
              <div className="form-group">
                <label>Notes (optional)</label>
                <input type="text" name="notes" placeholder="Any additional notes..." value={form.notes} onChange={handleFormChange} />
              </div>
              <button type="submit" className="btn-primary" disabled={formLoading}>
                {formLoading ? 'Adding...' : 'Add Expense'}
              </button>
            </form>
          </div>
        )}

        <div className="filter-tabs">
          {CATEGORIES.map(cat => (
            <button
              key={cat}
              className={`filter-tab ${selectedCategory === cat ? 'active' : ''}`}
              onClick={() => handleCategoryFilter(cat)}
            >
              {CATEGORY_ICONS[cat]} {cat}
            </button>
          ))}
        </div>

        {loading ? (
          <div className="loading-state">Loading expenses...</div>
        ) : expenses.length === 0 ? (
          <div className="empty-state">
            <div className="empty-icon">📭</div>
            <p>No expenses found. Add your first expense!</p>
          </div>
        ) : (
          <div className="expense-list">
            {expenses.map(exp => (
              <div key={exp._id} className="expense-item">
                <div className="expense-icon">{CATEGORY_ICONS[exp.category] || '📦'}</div>
                <div className="expense-info">
                  <div className="expense-title">{exp.title}</div>
                  <div className="expense-meta">
                    <span className="category-badge">{exp.category}</span>
                    <span className="expense-date">{new Date(exp.date).toLocaleDateString('en-IN')}</span>
                    {exp.notes && <span className="expense-notes">📝 {exp.notes}</span>}
                  </div>
                </div>
                <div className="expense-amount">₹{exp.amount.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</div>
                <button className="btn-delete" onClick={() => handleDelete(exp._id)}>🗑️</button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
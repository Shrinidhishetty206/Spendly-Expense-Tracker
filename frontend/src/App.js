
import React, { useEffect, useMemo, useState } from "react";
import "./App.css";

import {
  Wallet,
  TrendingUp,
  TrendingDown,
  Plus,
  Search,
  Download,
  Pencil,
  Trash2,
  ArrowUpRight,
  ArrowDownRight,
  RefreshCw,
  X,
  Receipt,
  ChartNoAxesCombined
} from "lucide-react";

import {
  ResponsiveContainer,
  AreaChart,
  Area,
  CartesianGrid,
  XAxis,
  YAxis,
  Tooltip,
  PieChart,
  Pie,
  Cell,
  Legend
} from "recharts";

import AddTransaction from "./components/AddTransaction";

const API_URL =
  (process.env.REACT_APP_API_URL || "http://localhost:5000/api").replace(/\/$/, "");

const COLORS = [
  "#a78bfa",
  "#f472b6",
  "#38bdf8",
  "#34d399",
  "#fbbf24",
  "#fb7185",
  "#818cf8"
];

const currency = (amount) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2
  }).format(Number(amount) || 0);

function App() {
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [showForm, setShowForm] = useState(false);
  const [editingTransaction, setEditingTransaction] = useState(null);

  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState("all");
  const [categoryFilter, setCategoryFilter] = useState("all");

  // Fetch transactions from MongoDB through the backend
  const fetchTransactions = async () => {
    try {
      setError("");
      const response = await fetch(`${API_URL}/transactions`);

      if (!response.ok) {
        throw new Error("Unable to load transactions.");
      }

      const data = await response.json();
      setTransactions(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(err.message || "Could not connect to the backend.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTransactions();
  }, []);

  // Add transaction
  const addTransaction = async (transactionData) => {
    const response = await fetch(`${API_URL}/transactions`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify(transactionData)
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || "Unable to add transaction.");
    }

    setTransactions((previous) => [data, ...previous]);
    setShowForm(false);
  };

  // Update transaction
  const updateTransaction = async (id, transactionData) => {
    const response = await fetch(`${API_URL}/transactions/${id}`, {
      method: "PUT",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify(transactionData)
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || "Unable to update transaction.");
    }

    setTransactions((previous) =>
      previous.map((item) => (item._id === id ? data : item))
    );

    setEditingTransaction(null);
  };

  // Delete transaction
  const deleteTransaction = async (id) => {
    const confirmed = window.confirm(
      "Are you sure you want to delete this transaction?"
    );

    if (!confirmed) return;

    try {
      const response = await fetch(`${API_URL}/transactions/${id}`, {
        method: "DELETE"
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to delete transaction.");
      }

      setTransactions((previous) =>
        previous.filter((item) => item._id !== id)
      );
    } catch (err) {
      window.alert(err.message);
    }
  };

  const closeForm = () => {
    setShowForm(false);
    setEditingTransaction(null);
  };

  // Calculate dashboard totals
  const totalIncome = transactions
    .filter((item) => item.type === "income")
    .reduce((total, item) => total + Number(item.amount), 0);

  const totalExpenses = transactions
    .filter((item) => item.type === "expense")
    .reduce((total, item) => total + Number(item.amount), 0);

  const balance = totalIncome - totalExpenses;

  // Search and filter transactions
  const filteredTransactions = useMemo(() => {
    return transactions.filter((item) => {
      const matchesSearch =
        item.title?.toLowerCase().includes(search.toLowerCase()) ||
        item.category?.toLowerCase().includes(search.toLowerCase());

      const matchesType =
        typeFilter === "all" || item.type === typeFilter;

      const matchesCategory =
        categoryFilter === "all" || item.category === categoryFilter;

      return matchesSearch && matchesType && matchesCategory;
    });
  }, [transactions, search, typeFilter, categoryFilter]);

  // Last six months chart data
  const monthlyData = useMemo(() => {
    const result = [];
    const today = new Date();

    for (let i = 5; i >= 0; i--) {
      const monthDate = new Date(
        today.getFullYear(),
        today.getMonth() - i,
        1
      );

      const month = monthDate.getMonth();
      const year = monthDate.getFullYear();

      const monthTransactions = transactions.filter((item) => {
        const date = new Date(item.date);
        return date.getMonth() === month && date.getFullYear() === year;
      });

      const income = monthTransactions
        .filter((item) => item.type === "income")
        .reduce((sum, item) => sum + Number(item.amount), 0);

      const expense = monthTransactions
        .filter((item) => item.type === "expense")
        .reduce((sum, item) => sum + Number(item.amount), 0);

      result.push({
        month: monthDate.toLocaleDateString("en-IN", {
          month: "short"
        }),
        income,
        expense
      });
    }

    return result;
  }, [transactions]);

  // Category-wise expense data
  const categoryData = useMemo(() => {
    const totals = {};

    transactions
      .filter((item) => item.type === "expense")
      .forEach((item) => {
        const category = item.category || "Other";
        totals[category] =
          (totals[category] || 0) + Number(item.amount);
      });

    return Object.entries(totals).map(([name, value]) => ({
      name,
      value
    }));
  }, [transactions]);

  const categories = [
    ...new Set(transactions.map((item) => item.category).filter(Boolean))
  ];

  // Export transactions to CSV
  const exportCSV = () => {
    if (transactions.length === 0) {
      window.alert("There are no transactions to export.");
      return;
    }

    const headers = ["Title", "Amount", "Type", "Category", "Date"];

    const rows = transactions.map((item) => [
      item.title,
      item.amount,
      item.type,
      item.category,
      new Date(item.date).toLocaleDateString("en-IN")
    ]);

    const escapeCSV = (value) =>
      `"${String(value ?? "").replace(/"/g, '""')}"`;

    const csvContent = [
      headers.map(escapeCSV).join(","),
      ...rows.map((row) => row.map(escapeCSV).join(","))
    ].join("\n");

    const blob = new Blob([csvContent], {
      type: "text/csv;charset=utf-8;"
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = "spendly-transactions.csv";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    URL.revokeObjectURL(url);
  };

  const formatDate = (date) => {
    if (!date) return "No date";

    return new Date(date).toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric"
    });
  };

  return (
    <div className="app-container">
      <aside className="sidebar">
        <div className="logo">
          <div className="logo-icon">
            <Wallet size={24} />
          </div>
          <h2>Spendly</h2>
        </div>

        <div className="sidebar-menu">
          <p className="menu-heading">MENU</p>

          <a href="#dashboard" className="menu-item active">
            <ChartNoAxesCombined size={19} />
            Dashboard
          </a>

          <a href="#transactions" className="menu-item">
            <Receipt size={19} />
            Transactions
          </a>
        </div>

        <div className="sidebar-bottom">
          <div className="sidebar-note">
            <Wallet size={21} />
            <p>Manage your money wisely with Spendly.</p>
          </div>
        </div>
      </aside>

      <main className="main-content" id="dashboard">
        <header className="topbar">
          <div>
            <h1>Dashboard</h1>
            <p>Welcome back! Here's your financial overview.</p>
          </div>

          <div className="topbar-actions">
            <button
              className="refresh-button"
              onClick={fetchTransactions}
              title="Refresh transactions"
            >
              <RefreshCw size={17} />
            </button>

            <button
              className="primary-button"
              onClick={() => setShowForm(true)}
            >
              <Plus size={18} />
              Add Transaction
            </button>
          </div>
        </header>

        {error && (
          <div className="error-banner">
            <span>{error}</span>
            <button onClick={fetchTransactions}>
              Try again
            </button>
          </div>
        )}

        <section className="stats-grid">
          <div className="stat-card balance-card">
            <div className="stat-top">
              <div className="stat-icon purple">
                <Wallet size={21} />
              </div>
              <span className="stat-label">Total Balance</span>
            </div>

            <h2>{currency(balance)}</h2>
            <p>Your available balance</p>
          </div>

          <div className="stat-card">
            <div className="stat-top">
              <div className="stat-icon green">
                <TrendingUp size={21} />
              </div>
              <span className="stat-label">Total Income</span>
            </div>

            <h2>{currency(totalIncome)}</h2>
            <p>
              <ArrowUpRight size={15} />
              Money received
            </p>
          </div>

          <div className="stat-card">
            <div className="stat-top">
              <div className="stat-icon red">
                <TrendingDown size={21} />
              </div>
              <span className="stat-label">Total Expenses</span>
            </div>

            <h2>{currency(totalExpenses)}</h2>
            <p>
              <ArrowDownRight size={15} />
              Money spent
            </p>
          </div>
        </section>

        <section className="content-grid">
          <div className="panel monthly-panel">
            <div className="panel-heading">
              <div>
                <h2>Financial Overview</h2>
                <p>Income and expenses over the last six months</p>
              </div>
            </div>

            <div className="chart-container">
              <ResponsiveContainer width="100%" height={280}>
                <AreaChart data={monthlyData}>
                  <defs>
                    <linearGradient id="incomeGradient" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#34d399" stopOpacity={0.3} />
                      <stop offset="95%" stopColor="#34d399" stopOpacity={0} />
                    </linearGradient>

                    <linearGradient id="expenseGradient" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#f472b6" stopOpacity={0.3} />
                      <stop offset="95%" stopColor="#f472b6" stopOpacity={0} />
                    </linearGradient>
                  </defs>

                  <CartesianGrid strokeDasharray="3 3" stroke="#393344" />

                  <XAxis
                    dataKey="month"
                    stroke="#aaa1b8"
                    tickLine={false}
                  />

                  <YAxis
                    stroke="#aaa1b8"
                    tickLine={false}
                    tickFormatter={(value) => `₹${value}`}
                  />

                  <Tooltip
                    formatter={(value) => currency(value)}
                    contentStyle={{
                      background: "#211d2b",
                      border: "1px solid #393146",
                      borderRadius: "10px",
                      color: "#fff"
                    }}
                  />

                  <Legend />

                  <Area
                    type="monotone"
                    dataKey="income"
                    name="Income"
                    stroke="#34d399"
                    fill="url(#incomeGradient)"
                    strokeWidth={2}
                  />

                  <Area
                    type="monotone"
                    dataKey="expense"
                    name="Expenses"
                    stroke="#f472b6"
                    fill="url(#expenseGradient)"
                    strokeWidth={2}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="panel category-panel">
            <div className="panel-heading">
              <div>
                <h2>Expense Categories</h2>
                <p>Where your money goes</p>
              </div>
            </div>

            {categoryData.length > 0 ? (
              <>
                <div className="pie-container">
                  <ResponsiveContainer width="100%" height={220}>
                    <PieChart>
                      <Pie
                        data={categoryData}
                        dataKey="value"
                        nameKey="name"
                        cx="50%"
                        cy="50%"
                        innerRadius={55}
                        outerRadius={85}
                        paddingAngle={4}
                      >
                        {categoryData.map((entry, index) => (
                          <Cell
                            key={entry.name}
                            fill={COLORS[index % COLORS.length]}
                          />
                        ))}
                      </Pie>

                      <Tooltip
                        formatter={(value) => currency(value)}
                        contentStyle={{
                          background: "#211d2b",
                          border: "1px solid #393146",
                          borderRadius: "10px",
                          color: "#fff"
                        }}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                </div>

                <div className="category-list">
                  {categoryData.map((item, index) => (
                    <div className="category-item" key={item.name}>
                      <span
                        className="category-dot"
                        style={{
                          background: COLORS[index % COLORS.length]
                        }}
                      />
                      <span>{item.name}</span>
                      <strong>{currency(item.value)}</strong>
                    </div>
                  ))}
                </div>
              </>
            ) : (
              <div className="empty-chart">
                <Receipt size={30} />
                <p>No expense data yet.</p>
              </div>
            )}
          </div>
        </section>

        <section className="panel transactions-panel" id="transactions">
          <div className="panel-heading transactions-heading">
            <div>
              <h2>Recent Transactions</h2>
              <p>View and manage your transactions</p>
            </div>

            <button className="export-button" onClick={exportCSV}>
              <Download size={17} />
              Export CSV
            </button>
          </div>

          <div className="filters">
            <div className="search-box">
              <Search size={18} />
              <input
                type="text"
                placeholder="Search transactions..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
              {search && (
                <button onClick={() => setSearch("")}>
                  <X size={15} />
                </button>
              )}
            </div>

            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
            >
              <option value="all">All Types</option>
              <option value="income">Income</option>
              <option value="expense">Expense</option>
            </select>

            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
            >
              <option value="all">All Categories</option>
              {categories.map((category) => (
                <option value={category} key={category}>
                  {category}
                </option>
              ))}
            </select>
          </div>

          {loading ? (
            <div className="loading-state">
              <RefreshCw className="spin" size={25} />
              <p>Loading transactions...</p>
            </div>
          ) : filteredTransactions.length === 0 ? (
            <div className="empty-state">
              <Receipt size={38} />
              <h3>No transactions found</h3>
              <p>
                {transactions.length === 0
                  ? "Add your first transaction to get started."
                  : "Try changing your search or filters."}
              </p>
              {transactions.length === 0 && (
                <button
                  className="primary-button"
                  onClick={() => setShowForm(true)}
                >
                  <Plus size={17} />
                  Add Transaction
                </button>
              )}
            </div>
          ) : (
            <div className="transaction-list">
              {filteredTransactions.map((item) => (
                <div className="transaction-row" key={item._id}>
                  <div className="transaction-info">
                    <div
                      className={`transaction-icon ${
                        item.type === "income" ? "income-icon" : "expense-icon"
                      }`}
                    >
                      {item.type === "income" ? (
                        <TrendingUp size={20} />
                      ) : (
                        <TrendingDown size={20} />
                      )}
                    </div>

                    <div>
                      <h3>{item.title}</h3>
                      <p>
                        {item.category} · {formatDate(item.date)}
                      </p>
                    </div>
                  </div>

                  <div className="transaction-right">
                    <strong
                      className={
                        item.type === "income"
                          ? "income-amount"
                          : "expense-amount"
                      }
                    >
                      {item.type === "income" ? "+" : "-"}
                      {currency(item.amount)}
                    </strong>

                    <div className="transaction-actions">
                      <button
                        className="edit-button"
                        title="Edit transaction"
                        onClick={() => setEditingTransaction(item)}
                      >
                        <Pencil size={16} />
                      </button>

                      <button
                        className="delete-button"
                        title="Delete transaction"
                        onClick={() => deleteTransaction(item._id)}
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          {!loading && filteredTransactions.length > 0 && (
            <div className="transaction-footer">
              Showing {filteredTransactions.length} of {transactions.length} transactions
            </div>
          )}
        </section>
      </main>

      {showForm && (
        <AddTransaction
          onAdd={addTransaction}
          onClose={closeForm}
        />
      )}

      {editingTransaction && (
        <AddTransaction
          transaction={editingTransaction}
          onAdd={addTransaction}
          onUpdate={updateTransaction}
          onClose={closeForm}
        />
      )}
    </div>
  );
}

export default App;

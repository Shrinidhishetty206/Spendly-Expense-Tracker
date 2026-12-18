
import React, { useEffect, useState } from "react";
import { X, PlusCircle, Save } from "lucide-react";

function AddTransaction({ onAdd, onUpdate, onClose, transaction }) {
  const today = new Date().toLocaleDateString("en-CA");
  const isEditing = Boolean(transaction);

  const [formData, setFormData] = useState({
    title: "",
    amount: "",
    type: "expense",
    category: "Food",
    date: today
  });

  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (transaction) {
      setFormData({
        title: transaction.title || "",
        amount: transaction.amount ?? "",
        type: transaction.type || "expense",
        category: transaction.category || "Food",
        date: transaction.date
          ? new Date(transaction.date).toLocaleDateString("en-CA")
          : today
      });
    }
  }, [transaction, today]);

  const handleChange = (e) => {
    const { name, value } = e.target;

    setFormData((previous) => ({
      ...previous,
      [name]: value
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!formData.title.trim()) {
      setError("Please enter a transaction title.");
      return;
    }

    if (!formData.amount || Number(formData.amount) <= 0) {
      setError("Please enter a valid amount greater than zero.");
      return;
    }

    if (!formData.date) {
      setError("Please select a date.");
      return;
    }

    setError("");
    setSaving(true);

    const transactionData = {
      title: formData.title.trim(),
      amount: Number(formData.amount),
      type: formData.type,
      category: formData.category,
      date: new Date(`${formData.date}T12:00:00`).toISOString()
    };

    try {
      if (isEditing) {
        await onUpdate(transaction._id, transactionData);
      } else {
        await onAdd(transactionData);
      }
    } catch (err) {
      setError(err.message || "Unable to save transaction.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div style={styles.overlay}>
      <div style={styles.modal}>
        <div style={styles.header}>
          <div>
            <h2 style={styles.heading}>
              {isEditing ? "Edit Transaction" : "Add Transaction"}
            </h2>

            <p style={styles.subtitle}>
              {isEditing
                ? "Update your transaction details"
                : "Enter your income or expense details"}
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            style={styles.closeButton}
            disabled={saving}
          >
            <X size={22} />
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          <label style={styles.label}>Transaction Title</label>

          <input
            type="text"
            name="title"
            placeholder="Example: Monthly Salary"
            value={formData.title}
            onChange={handleChange}
            style={styles.input}
            required
          />

          <label style={styles.label}>Amount (₹)</label>

          <input
            type="number"
            name="amount"
            placeholder="Enter amount"
            value={formData.amount}
            onChange={handleChange}
            min="0.01"
            step="0.01"
            style={styles.input}
            required
          />

          <label style={styles.label}>Transaction Type</label>

          <select
            name="type"
            value={formData.type}
            onChange={handleChange}
            style={styles.input}
          >
            <option value="expense">Expense</option>
            <option value="income">Income</option>
          </select>

          <label style={styles.label}>Category</label>

          <select
            name="category"
            value={formData.category}
            onChange={handleChange}
            style={styles.input}
          >
            <option value="Food">Food</option>
            <option value="Shopping">Shopping</option>
            <option value="Transport">Transport</option>
            <option value="Bills">Bills</option>
            <option value="Other">Other</option>
            <option value="Salary">Salary</option>
            <option value="Personal">Personal</option>
          </select>

          <label style={styles.label}>Date</label>

          <input
            type="date"
            name="date"
            value={formData.date}
            onChange={handleChange}
            style={styles.input}
            required
          />

          {error && <p style={styles.error}>{error}</p>}

          <div style={styles.buttons}>
            <button
              type="button"
              onClick={onClose}
              style={styles.cancelButton}
              disabled={saving}
            >
              Cancel
            </button>

            <button
              type="submit"
              style={styles.submitButton}
              disabled={saving}
            >
              {isEditing ? (
                <Save size={17} />
              ) : (
                <PlusCircle size={17} />
              )}

              {saving
                ? "Saving..."
                : isEditing
                  ? "Update Transaction"
                  : "Add Transaction"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

const styles = {
  overlay: {
    position: "fixed",
    inset: 0,
    background: "rgba(0, 0, 0, 0.7)",
    display: "flex",
    justifyContent: "center",
    alignItems: "center",
    padding: "16px",
    zIndex: 1000
  },

  modal: {
    background: "#171421",
    color: "#ffffff",
    width: "100%",
    maxWidth: "450px",
    padding: "28px",
    borderRadius: "16px",
    border: "1px solid #393146",
    maxHeight: "90vh",
    overflowY: "auto",
    boxSizing: "border-box"
  },

  header: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: "24px"
  },

  heading: {
    margin: 0,
    fontSize: "23px"
  },

  subtitle: {
    color: "#a39caf",
    fontSize: "13px",
    marginTop: "7px"
  },

  closeButton: {
    background: "transparent",
    border: "none",
    color: "#ffffff",
    cursor: "pointer"
  },

  label: {
    display: "block",
    marginBottom: "8px",
    marginTop: "16px",
    fontSize: "14px",
    color: "#d8d3e2"
  },

  input: {
    width: "100%",
    boxSizing: "border-box",
    padding: "12px",
    background: "#211d2b",
    border: "1px solid #393146",
    borderRadius: "8px",
    color: "#ffffff",
    outline: "none",
    fontSize: "14px"
  },

  error: {
    color: "#f87171",
    fontSize: "13px",
    marginTop: "14px"
  },

  buttons: {
    display: "flex",
    justifyContent: "flex-end",
    gap: "12px",
    marginTop: "26px",
    flexWrap: "wrap"
  },

  cancelButton: {
    padding: "11px 18px",
    borderRadius: "8px",
    border: "1px solid #514960",
    background: "transparent",
    color: "#ffffff",
    cursor: "pointer"
  },

  submitButton: {
    padding: "11px 18px",
    borderRadius: "8px",
    border: "none",
    background: "#a78bfa",
    color: "#171421",
    fontWeight: "600",
    cursor: "pointer",
    display: "flex",
    alignItems: "center",
    gap: "8px"
  }
};

export default AddTransaction;


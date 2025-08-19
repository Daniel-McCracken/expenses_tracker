import React, { useEffect, useMemo, useRef, useState } from "react";
import { motion } from "framer-motion";
import { PieChart, Pie, Cell, Tooltip as ReTooltip, ResponsiveContainer, LineChart, Line, XAxis, YAxis, CartesianGrid, Legend, RadialBarChart, RadialBar } from "recharts";
import { Plus, Upload, Download, Trash2, Search, Wallet, PiggyBank, Tag, Calendar, Edit3, Save, X, Layers, RefreshCcw, BarChart2 } from "lucide-react";

// --- Minimal UI primitives (fallback if shadcn/ui isn't present) ---
// You can replace these with shadcn/ui for a richer look in your own project.
const Button = ({ className = "", ...props }) => (
  <button className={`px-3 py-2 rounded-2xl shadow-sm border bg-white hover:bg-gray-50 active:scale-[.99] ${className}`} {...props} />
);
const Input = ({ className = "", ...props }) => (
  <input className={`w-full px-3 py-2 rounded-xl border bg-white focus:outline-none focus:ring focus:ring-indigo-200 ${className}`} {...props} />
);
const Select = ({ className = "", children, ...props }) => (
  <select className={`w-full px-3 py-2 rounded-xl border bg-white focus:outline-none focus:ring focus:ring-indigo-200 ${className}`} {...props}>{children}</select>
);
const Card = ({ className = "", children }) => (
  <div className={`rounded-2xl bg-white/80 backdrop-blur border shadow-sm ${className}`}>{children}</div>
);
const CardHeader = ({ children, className = "" }) => (
  <div className={`px-4 pt-4 pb-2 flex items-center justify-between ${className}`}>{children}</div>
);
const CardContent = ({ children, className = "" }) => (
  <div className={`px-4 pb-4 ${className}`}>{children}</div>
);

// Simple Modal component
const Modal = ({ isOpen, onClose, title, children }) => {
  if (!isOpen) return null;
  
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50" onClick={onClose}>
      <div className="bg-white rounded-2xl shadow-xl max-w-md w-full mx-4" onClick={e => e.stopPropagation()}>
        <div className="flex items-center justify-between p-4 border-b">
          <h3 className="text-lg font-semibold">{title}</h3>
          <Button onClick={onClose} className="p-1 hover:bg-gray-100">
            <X className="w-4 h-4"/>
          </Button>
        </div>
        <div className="p-4">
          {children}
        </div>
      </div>
    </div>
  );
};

// --- Helpers ---
const currency = (n) => (n || n === 0) ? n.toLocaleString(undefined, { style: "currency", currency: "USD" }) : "";
const uid = () => Math.random().toString(36).slice(2, 9);
const MONTHS = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];

const DEFAULT_CATEGORIES = [
  { id: "groceries", name: "Groceries", color: "#60a5fa" },
  { id: "rent", name: "Rent", color: "#f87171" },
  { id: "transport", name: "Transport", color: "#34d399" },
  { id: "utilities", name: "Utilities", color: "#fbbf24" },
  { id: "fun", name: "Fun", color: "#a78bfa" },
  { id: "other", name: "Other", color: "#94a3b8" },
  { id: "salary", name: "Salary", color: "#22c55e" },
  { id: "side", name: "Side Income", color: "#06b6d4" },
];

const SAMPLE = () => {
  const now = new Date();
  const lastMonth = new Date(now.getFullYear(), now.getMonth() - 1, 15);
  return [
    { id: uid(), date: now.toISOString().slice(0,10), description: "Rent", amount: 1400, type: "expense", category: "rent", tags: ["home"] },
    { id: uid(), date: now.toISOString().slice(0,10), description: "Groceries", amount: 160, type: "expense", category: "groceries", tags: ["food"] },
    { id: uid(), date: now.toISOString().slice(0,10), description: "Salary", amount: 3200, type: "income", category: "salary", tags: ["work"] },
    { id: uid(), date: lastMonth.toISOString().slice(0,10), description: "Train pass", amount: 80, type: "expense", category: "transport", tags: ["commute"] },
    { id: uid(), date: lastMonth.toISOString().slice(0,10), description: "Freelance", amount: 600, type: "income", category: "side", tags: ["gig"] },
  ];
};

const STORAGE_KEY = "budget-tracker-v1";

function usePersistentState(defaultValue) {
  const [state, setState] = useState(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? JSON.parse(raw) : defaultValue;
    } catch (error) {
      console.warn('Failed to load data from localStorage:', error);
      return defaultValue;
    }
  });
  
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (error) {
      console.error('Failed to save data to localStorage:', error);
      alert('Warning: Unable to save your data. Your changes may be lost when you refresh the page.');
    }
  }, [state]);
  
  return [state, setState];
}

function groupByMonth(transactions) {
  const map = {};
  for (const t of transactions) {
    // Handle date more safely - assume input is YYYY-MM-DD format
    let key;
    if (typeof t.date === 'string' && t.date.match(/^\d{4}-\d{2}-\d{2}$/)) {
      // Extract year-month directly from string to avoid timezone issues
      key = t.date.slice(0, 7); // YYYY-MM
    } else {
      // Fallback to Date parsing
      const d = new Date(t.date);
      if (isNaN(d.getTime())) {
        console.warn('Invalid date:', t.date);
        key = new Date().toISOString().slice(0, 7); // Use current month as fallback
      } else {
        key = `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}`;
      }
    }
    map[key] = map[key] || [];
    map[key].push(t);
  }
  return map;
}

function parseCSV(text) {
  try {
    const lines = text.trim().split(/\r?\n/);
    if (lines.length < 2) {
      throw new Error('CSV file must have at least a header row and one data row');
    }
    
    const headers = lines[0].split(",").map(h => h.trim().replace(/['"]/g, ''));
    const expectedHeaders = ['id', 'date', 'description', 'amount', 'type', 'category', 'tags'];
    
    // Check if we have the required headers
    const hasRequiredHeaders = ['date', 'description', 'amount'].every(h => 
      headers.some(header => header.toLowerCase().includes(h.toLowerCase()))
    );
    
    if (!hasRequiredHeaders) {
      throw new Error('CSV must contain at least: date, description, amount columns');
    }
    
    const rows = lines.slice(1).map((line, index) => {
      if (!line.trim()) return null; // Skip empty lines
      
      // Better CSV parsing that handles quoted fields
      const cols = [];
      let current = '';
      let inQuotes = false;
      
      for (let i = 0; i < line.length; i++) {
        const char = line[i];
        if (char === '"') {
          inQuotes = !inQuotes;
        } else if (char === ',' && !inQuotes) {
          cols.push(current.trim().replace(/^["']|["']$/g, ''));
          current = '';
        } else {
          current += char;
        }
      }
      cols.push(current.trim().replace(/^["']|["']$/g, ''));
      
      const obj = {};
      headers.forEach((h, i) => obj[h] = cols[i] || '');
      return obj;
    }).filter(Boolean);
    
    // Map to standard format
    return rows.map((r, index) => {
      const amount = parseFloat(r.amount || r.Amount || '0');
      if (isNaN(amount)) {
        console.warn(`Invalid amount in row ${index + 2}: ${r.amount || r.Amount}`);
      }
      
      return {
        id: r.id || r.Id || uid(),
        date: r.date || r.Date || new Date().toISOString().slice(0,10),
        description: r.description || r.Description || 'Imported transaction',
        amount: isNaN(amount) ? 0 : Math.abs(amount),
        type: (r.type || r.Type || 'expense').toLowerCase() === 'income' ? 'income' : 'expense',
        category: r.category || r.Category || 'other',
        tags: (r.tags || r.Tags || '').split('|').filter(Boolean),
      };
    });
  } catch (error) {
    console.error('CSV parsing error:', error);
    throw new Error(`Failed to parse CSV: ${error.message}`);
  }
}

function toCSV(transactions) {
  const headers = ["id","date","description","amount","type","category","tags"];
  const lines = [headers.join(",")];
  for (const t of transactions) {
    lines.push([
      t.id,
      t.date,
      t.description?.replace(/,/g," ") || "",
      t.amount,
      t.type,
      t.category,
      (t.tags||[]).join("|")
    ].join(","));
  }
  return lines.join("\n");
}

export default function BudgetTrackerApp() {
  const [state, setState] = usePersistentState({
    transactions: SAMPLE(),
    categories: DEFAULT_CATEGORIES,
    budgets: { // monthly overall budget & per-category budgets
      // key: YYYY-MM -> { overall: number, perCat: { [catId]: number } }
    },
    viewMonth: new Date().toISOString().slice(0,7),
    query: "",
    layout: { showIncome: true, showExpenses: true, showTrends: true, showCategories: true },
  });

  const { transactions, categories, budgets, query, viewMonth } = state;

  const filtered = useMemo(() => {
    const q = query.toLowerCase();
    return transactions.filter(t => (
      !q ||
      t.description?.toLowerCase().includes(q) ||
      t.category?.toLowerCase().includes(q) ||
      (t.tags||[]).join(" ").toLowerCase().includes(q)
    ));
  }, [transactions, query]);

  const byMonth = useMemo(() => groupByMonth(filtered), [filtered]);
  const monthKeys = useMemo(() => Object.keys(byMonth).sort(), [byMonth]);
  const currentMonthTx = byMonth[viewMonth] || [];

  const sums = useMemo(() => {
    const totalIncome = filtered.filter(t=>t.type==='income').reduce((a,b)=>a+b.amount,0);
    const totalExpense = filtered.filter(t=>t.type==='expense').reduce((a,b)=>a+b.amount,0);
    const balance = totalIncome - totalExpense;
    return { totalIncome, totalExpense, balance };
  }, [filtered]);

  const categoryMap = useMemo(() => Object.fromEntries(categories.map(c=>[c.id,c])), [categories]);

  const categoryBreakdown = useMemo(() => {
    const map = {};
    for (const t of currentMonthTx) {
      const key = t.type === 'expense' ? t.category : t.category || 'income';
      map[key] = (map[key] || 0) + (t.type==='expense' ? t.amount : 0);
    }
    return Object.entries(map).map(([id, value]) => ({
      name: categoryMap[id]?.name || id,
      value,
      color: categoryMap[id]?.color || "#999999"
    })).filter(d=>d.value>0);
  }, [currentMonthTx, categoryMap]);

  const trendData = useMemo(() => {
    // monthly totals: income and expense
    const map = {};
    for (const t of filtered) {
      // Use same date handling as groupByMonth for consistency
      let key;
      if (typeof t.date === 'string' && t.date.match(/^\d{4}-\d{2}-\d{2}$/)) {
        key = t.date.slice(0, 7); // YYYY-MM
      } else {
        const d = new Date(t.date);
        if (isNaN(d.getTime())) {
          console.warn('Invalid date in trend calculation:', t.date);
          continue; // Skip invalid dates
        }
        key = `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}`;
      }
      map[key] = map[key] || { month: key, Income: 0, Expense: 0 };
      if (t.type === 'income') map[key].Income += t.amount; else map[key].Expense += t.amount;
    }
    return Object.values(map).sort((a,b)=>a.month.localeCompare(b.month));
  }, [filtered]);

  const monthBudget = budgets[viewMonth] || { overall: 0, perCat: {} };
  const spentThisMonth = categoryBreakdown.reduce((a,b)=>a+b.value,0);
  const budgetProgress = useMemo(() => {
    const total = monthBudget.overall || 0;
    const pct = total > 0 ? Math.min(100, Math.round((spentThisMonth/total)*100)) : 0;
    return { total, pct, remaining: Math.max(0, total - spentThisMonth) };
  }, [monthBudget, spentThisMonth]);

  // --- CRUD ---
  const addTx = (tx) => setState(s=>({ ...s, transactions: [{...tx, id: uid()}, ...s.transactions] }));
  const updateTx = (id, patch) => setState(s=>({ ...s, transactions: s.transactions.map(t=>t.id===id?{...t, ...patch}:t) }));
  const deleteTx = (id) => setState(s=>({ ...s, transactions: s.transactions.filter(t=>t.id!==id) }));

  // --- Drag & Drop ---
  const [dragTxId, setDragTxId] = useState(null);
  const onDragStartTx = (id) => setDragTxId(id);
  const onDropToCategory = (catId) => {
    if (!dragTxId) return;
    updateTx(dragTxId, { category: catId, type: catId === 'salary' || catId === 'side' ? 'income' : 'expense' });
    setDragTxId(null);
  };

  const [dragTrash, setDragTrash] = useState(false);

  // --- CSV import/export ---
  const fileInputRef = useRef(null);
  const handleExport = () => {
    const csv = toCSV(transactions);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = 'transactions.csv'; a.click();
    URL.revokeObjectURL(url);
  };
  const handleImport = async (file) => {
    try {
      if (!file.name.toLowerCase().endsWith('.csv')) {
        alert('Please select a CSV file');
        return;
      }
      
      const text = await file.text();
      const rows = parseCSV(text);
      
      if (rows.length === 0) {
        alert('No valid transactions found in the CSV file');
        return;
      }
      
      setState(s=>({ ...s, transactions: [...rows, ...s.transactions] }));
      alert(`Successfully imported ${rows.length} transaction${rows.length !== 1 ? 's' : ''}`);
    } catch (error) {
      console.error('Import error:', error);
      alert(`Failed to import CSV: ${error.message}`);
    }
  };

  // --- Forms ---
  const getCurrentDateString = () => {
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const day = String(now.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  };
  
  const [form, setForm] = useState({ date: getCurrentDateString(), description: "", amount: "", type: "expense", category: "groceries", tags: "" });
  const [formErrors, setFormErrors] = useState({});
  
  // --- Modal states ---
  const [showBudgetModal, setShowBudgetModal] = useState(false);
  const [showCategoryModal, setShowCategoryModal] = useState(false);
  const [budgetInput, setBudgetInput] = useState("");
  const [newCategory, setNewCategory] = useState({ name: "", color: "#10b981" });
  
  const validateForm = () => {
    const errors = {};
    
    if (!form.description?.trim()) {
      errors.description = 'Description is required';
    }
    
    if (!form.amount || isNaN(Number(form.amount)) || Number(form.amount) <= 0) {
      errors.amount = 'Amount must be a positive number';
    }
    
    if (!form.date) {
      errors.date = 'Date is required';
    } else {
      const date = new Date(form.date);
      if (isNaN(date.getTime())) {
        errors.date = 'Invalid date format';
      }
    }
    
    if (!form.category) {
      errors.category = 'Category is required';
    }
    
    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };
  
  const submit = (e) => { 
    e.preventDefault();
    
    if (!validateForm()) {
      return;
    }
    
    try {
      addTx({ 
        ...form, 
        amount: Number(form.amount), 
        description: form.description.trim(),
        tags: form.tags ? form.tags.split(',').map(s=>s.trim()).filter(Boolean) : [] 
      });
      setForm({ ...form, description: "", amount: "", tags: "" });
      setFormErrors({});
    } catch (error) {
      console.error('Error adding transaction:', error);
      alert('Failed to add transaction. Please try again.');
    }
  };

  // --- Responsive columns ---
  const grid = "grid grid-cols-1 xl:grid-cols-3 gap-4";

  // Colors for Pie
  const colors = categoryBreakdown.map(d=>d.color);

  // --- UI ---
  return (
    <div className="min-h-screen w-full bg-gradient-to-br from-indigo-50 via-white to-teal-50 text-gray-900">
      <header className="sticky top-0 z-20 bg-white/70 backdrop-blur border-b">
        <div className="max-w-7xl mx-auto px-4 py-3 flex flex-wrap items-center gap-3">
          <motion.h1 initial={{opacity:0,y:-8}} animate={{opacity:1,y:0}} className="text-xl font-semibold flex items-center gap-2">
            <BarChart2 className="w-5 h-5"/> Budget Tracker
          </motion.h1>
          <div className="ml-auto flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="absolute left-3 top-2.5 w-4 h-4 text-gray-400"/>
              <Input placeholder="Search description, category, tags" className="pl-9 w-64" value={state.query} onChange={e=>setState(s=>({...s, query: e.target.value}))}/>
            </div>
            <Select value={viewMonth} onChange={e=>setState(s=>({...s, viewMonth: e.target.value}))} className="w-36">
              {monthKeys.map(k=>{
                const [y,m] = k.split('-');
                return <option key={k} value={k}>{MONTHS[Number(m)-1]} {y}</option>
              })}
            </Select>
            <Button onClick={()=>fileInputRef.current?.click()} title="Import CSV (or drag a file onto the app)"><Upload className="w-4 h-4"/></Button>
            <input ref={fileInputRef} type="file" accept=".csv" className="hidden" onChange={e=>e.target.files?.[0] && handleImport(e.target.files[0])}/>
            <Button onClick={handleExport} title="Export CSV"><Download className="w-4 h-4"/></Button>
          </div>
        </div>
      </header>

      {/* Global drag file drop */}
      <div onDragOver={(e)=>{e.preventDefault();}} onDrop={(e)=>{
        e.preventDefault();
        if (e.dataTransfer.files?.[0]) handleImport(e.dataTransfer.files[0]);
      }}>

      <main className="max-w-7xl mx-auto p-4">
        {/* Summary Widgets */}
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 mb-4">
          <Card>
            <CardHeader>
              <div className="flex items-center gap-2 font-medium"><Wallet className="w-4 h-4"/> Total Income</div>
              <div className="text-sm text-gray-500">All time</div>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-semibold">{currency(sums.totalIncome)}</div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <div className="flex items-center gap-2 font-medium"><Trash2 className="w-4 h-4"/> Total Spending</div>
              <div className="text-sm text-gray-500">All time</div>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-semibold">{currency(sums.totalExpense)}</div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <div className="flex items-center gap-2 font-medium"><PiggyBank className="w-4 h-4"/> Balance</div>
              <div className="text-sm text-gray-500">Income - Spending</div>
            </CardHeader>
            <CardContent>
              <div className={`text-2xl font-semibold ${sums.balance>=0?"text-emerald-600":"text-rose-600"}`}>{currency(sums.balance)}</div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <div className="flex items-center gap-2 font-medium"><Calendar className="w-4 h-4"/> {viewMonth} Budget</div>
              <Button onClick={()=>{
                setBudgetInput(String(monthBudget.overall || ""));
                setShowBudgetModal(true);
              }}>Set</Button>
            </CardHeader>
            <CardContent>
              <div className="flex items-center gap-4">
                <div className="w-28 h-28">
                  <ResponsiveContainer width="100%" height="100%">
                    <RadialBarChart innerRadius="60%" outerRadius="100%" data={[{ name:"Spent", value: Math.max(1,budgetProgress.pct) }]} startAngle={90} endAngle={-270}>
                      <RadialBar dataKey="value" cornerRadius={50} />
                    </RadialBarChart>
                  </ResponsiveContainer>
                </div>
                <div>
                  <div className="text-sm text-gray-600">Overall</div>
                  <div className="text-xl font-semibold">{currency(monthBudget.overall||0)}</div>
                  <div className="text-sm">Spent: {currency(spentThisMonth)} ({budgetProgress.pct}%)</div>
                  <div className="text-sm">Remaining: {currency(budgetProgress.remaining)}</div>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        <div className={grid}>
          {/* Left column: Data Entry & Categories */}
          <div className="space-y-4">
            <Card>
              <CardHeader>
                <div className="flex items-center gap-2 font-medium"><Plus className="w-4 h-4"/> Add Transaction</div>
              </CardHeader>
              <CardContent>
                <form onSubmit={submit} className="grid grid-cols-2 md:grid-cols-3 gap-3">
                  <div>
                    <Input type="date" value={form.date} onChange={e=>setForm(f=>({...f, date:e.target.value}))} className={formErrors.date ? "border-red-500" : ""}/>
                    {formErrors.date && <div className="text-red-500 text-xs mt-1">{formErrors.date}</div>}
                  </div>
                  <div>
                    <Input placeholder="Description" value={form.description} onChange={e=>setForm(f=>({...f, description:e.target.value}))} className={formErrors.description ? "border-red-500" : ""}/>
                    {formErrors.description && <div className="text-red-500 text-xs mt-1">{formErrors.description}</div>}
                  </div>
                  <div>
                    <Input type="number" step="0.01" placeholder="Amount" value={form.amount} onChange={e=>setForm(f=>({...f, amount:e.target.value}))} className={formErrors.amount ? "border-red-500" : ""}/>
                    {formErrors.amount && <div className="text-red-500 text-xs mt-1">{formErrors.amount}</div>}
                  </div>
                  <Select value={form.type} onChange={e=>setForm(f=>({...f, type:e.target.value}))}>
                    <option value="expense">Expense</option>
                    <option value="income">Income</option>
                  </Select>
                  <div>
                    <Select value={form.category} onChange={e=>setForm(f=>({...f, category:e.target.value}))} className={formErrors.category ? "border-red-500" : ""}>
                      {categories.map(c=> <option key={c.id} value={c.id}>{c.name}</option> )}
                    </Select>
                    {formErrors.category && <div className="text-red-500 text-xs mt-1">{formErrors.category}</div>}
                  </div>
                  <Input placeholder="tags (comma separated)" value={form.tags} onChange={e=>setForm(f=>({...f, tags:e.target.value}))}/>
                  <div className="col-span-2 md:col-span-3 flex gap-2">
                    <Button type="submit" className="bg-indigo-600 text-black border-indigo-600">Add</Button>
                    <Button type="button" className="border-rose-300 bg-rose-50" onClick={()=>{setForm({ date: getCurrentDateString(), description:"", amount:"", type:"expense", category: categories[0]?.id||"other", tags:""}); setFormErrors({});}}><RefreshCcw className="w-4 h-4"/></Button>
                  </div>
                </form>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <div className="flex items-center gap-2 font-medium"><Layers className="w-4 h-4"/> Categories (drag a transaction onto a chip to recategorize)</div>
                <Button onClick={()=>{
                  setNewCategory({ name: "", color: "#10b981" });
                  setShowCategoryModal(true);
                }}>Add</Button>
              </CardHeader>
              <CardContent>
                <div className="flex flex-wrap gap-2">
                  {categories.map(c => (
                    <div key={c.id}
                      className="px-3 py-1 rounded-full text-sm border cursor-pointer"
                      style={{ background: c.color+"22", borderColor: c.color }}
                      onDragOver={(e)=>e.preventDefault()}
                      onDrop={()=>onDropToCategory(c.id)}
                      title="Drop a transaction here to set its category"
                    >{c.name}</div>
                  ))}
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <div className="font-medium">Layout</div>
              </CardHeader>
              <CardContent>
                <div className="flex flex-wrap gap-3">
                  {Object.entries(state.layout).map(([k,v])=> (
                    <label key={k} className="flex items-center gap-2 text-sm">
                      <input type="checkbox" checked={v} onChange={(e)=>setState(s=>({...s, layout: { ...s.layout, [k]: e.target.checked }}))}/>
                      <span className="capitalize">{k.replace("show","")}</span>
                    </label>
                  ))}
                </div>
              </CardContent>
            </Card>

            {/* Drag to delete */}
            <Card>
              <CardHeader>
                <div className="flex items-center gap-2 font-medium text-rose-600"><Trash2 className="w-4 h-4"/> Drag here to delete</div>
              </CardHeader>
              <CardContent>
                <div onDragOver={(e)=>{e.preventDefault(); setDragTrash(true);}}
                     onDragLeave={()=>setDragTrash(false)}
                     onDrop={(e)=>{ e.preventDefault(); if (dragTxId) { deleteTx(dragTxId); setDragTxId(null);} setDragTrash(false);} }
                     className={`h-16 rounded-xl border-2 border-dashed flex items-center justify-center ${dragTrash?"border-rose-500 bg-rose-50":"border-rose-200"}`}>
                  Drop transaction to delete
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Middle column: Transactions Table */}
          <div className="space-y-4 xl:col-span-2">
            <Card>
              <CardHeader>
                <div className="flex items-center gap-2 font-medium"><Tag className="w-4 h-4"/> Transactions ({currentMonthTx.length})</div>
                <div className="text-sm text-gray-500">Currently viewing: {viewMonth}</div>
              </CardHeader>
              <CardContent>
                <div className="overflow-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="text-left text-gray-500">
                        <th className="py-2">Date</th>
                        <th>Description</th>
                        <th>Category</th>
                        <th>Type</th>
                        <th className="text-right">Amount</th>
                        <th className="text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {currentMonthTx.map(t => (
                        <tr key={t.id} draggable onDragStart={()=>onDragStartTx(t.id)} className="border-t hover:bg-gray-50">
                          <td className="py-2"><Input type="date" value={t.date} onChange={e=>updateTx(t.id,{date:e.target.value})}/></td>
                          <td><Input value={t.description} onChange={e=>updateTx(t.id,{description:e.target.value})}/></td>
                          <td>
                            <Select value={t.category} onChange={e=>updateTx(t.id,{category:e.target.value})}>
                              {categories.map(c=> <option key={c.id} value={c.id}>{c.name}</option>)}
                            </Select>
                          </td>
                          <td>
                            <Select value={t.type} onChange={e=>updateTx(t.id,{type:e.target.value})}>
                              <option value="expense">expense</option>
                              <option value="income">income</option>
                            </Select>
                          </td>
                          <td className="text-right"><Input type="number" step="0.01" value={t.amount} onChange={e=>updateTx(t.id,{amount:Number(e.target.value)})}/></td>
                          <td className="text-right">
                            <Button className="border-rose-300" onClick={()=>deleteTx(t.id)}><Trash2 className="w-4 h-4"/></Button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </CardContent>
            </Card>

            {/* Charts */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Card className="h-80">
                <CardHeader>
                  <div className="font-medium">Spending by Category ({viewMonth})</div>
                </CardHeader>
                <CardContent className="h-64">
                  {categoryBreakdown.length ? (
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie data={categoryBreakdown} dataKey="value" nameKey="name" outerRadius={100}>
                          {categoryBreakdown.map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={colors[index % colors.length]} />
                          ))}
                        </Pie>
                        <ReTooltip formatter={(v,name)=>[currency(v), name]} />
                        <Legend/>
                      </PieChart>
                    </ResponsiveContainer>
                  ) : <div className="text-sm text-gray-500">No expenses this month yet.</div>}
                </CardContent>
              </Card>

              <Card className="h-80">
                <CardHeader>
                  <div className="font-medium">Income vs Expense (Trend)</div>
                </CardHeader>
                <CardContent className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={trendData}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="month" />
                      <YAxis />
                      <ReTooltip formatter={(v)=>currency(Number(v))} />
                      <Legend />
                      <Line type="monotone" dataKey="Income" stroke="#10b981" strokeWidth={2} dot={false} />
                      <Line type="monotone" dataKey="Expense" stroke="#ef4444" strokeWidth={2} dot={false} />
                    </LineChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>
            </div>

            {/* Per-category budgets */}
            <Card>
              <CardHeader>
                <div className="font-medium">Per-Category Budgets ({viewMonth})</div>
                <Button onClick={()=>{
                  const copyFrom = prompt("Copy budgets from month (YYYY-MM), optional");
                  if (copyFrom && budgets[copyFrom]) {
                    setState(s=>({ ...s, budgets: { ...s.budgets, [viewMonth]: { overall: s.budgets[viewMonth]?.overall||0, perCat: { ...budgets[copyFrom].perCat } } }}));
                  }
                }}>Copy From…</Button>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {categories.filter(c=>c.id!=='salary' && c.id!=='side').map(c=>{
                    const spent = currentMonthTx.filter(t=>t.type==='expense' && t.category===c.id).reduce((a,b)=>a+b.amount,0);
                    const cap = monthBudget.perCat?.[c.id] || 0;
                    const pct = cap>0 ? Math.min(100, Math.round((spent/cap)*100)) : 0;
                    return (
                      <div key={c.id} className="flex items-center gap-3 border rounded-xl p-3" style={{borderColor:c.color}}>
                        <div className="w-20 h-20">
                          <ResponsiveContainer width="100%" height="100%">
                            <RadialBarChart innerRadius="60%" outerRadius="100%" data={[{name:"spent", value: Math.max(1,pct)}]} startAngle={90} endAngle={-270}>
                              <RadialBar dataKey="value" cornerRadius={50} />
                            </RadialBarChart>
                          </ResponsiveContainer>
                        </div>
                        <div className="flex-1">
                          <div className="font-medium" style={{color:c.color}}>{c.name}</div>
                          <div className="text-sm">Budget: {currency(cap)} · Spent: {currency(spent)} ({pct}%)</div>
                          <div className="flex gap-2 mt-2">
                            <Input type="number" step="0.01" placeholder="Set budget" value={cap}
                              onChange={e=>{
                                const v = Number(e.target.value||0);
                                setState(s=>({ ...s, budgets: { ...s.budgets, [viewMonth]: { overall: monthBudget.overall||0, perCat: { ...(s.budgets[viewMonth]?.perCat||{}), [c.id]: v } } }}));
                              }}/>
                          </div>
                        </div>
                      </div>
                    )
                  })}
                </div>
              </CardContent>
            </Card>

          </div>
        </div>
      </main>
      </div>

      {/* Floating help */}
      <div className="fixed bottom-4 right-4">
        <Card className="p-3">
          <div className="text-sm text-gray-600 max-w-xs">
            Tips: Drag a row to a category chip to recategorize. Drag onto the red box to delete. Import CSV via the toolbar or by dropping a file anywhere. Data is saved in your browser (localStorage).
          </div>
        </Card>
      </div>

      <footer className="text-center text-xs text-gray-500 py-6">Built with ❤️ — works on mobile & desktop</footer>
      
      {/* Budget Modal */}
      <Modal isOpen={showBudgetModal} onClose={() => setShowBudgetModal(false)} title={`Set Budget for ${viewMonth}`}>
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium mb-2">Monthly Budget Amount</label>
            <Input 
              type="number" 
              step="0.01" 
              placeholder="Enter budget amount" 
              value={budgetInput}
              onChange={e => setBudgetInput(e.target.value)}
              autoFocus
            />
          </div>
          <div className="flex gap-2 justify-end">
            <Button onClick={() => setShowBudgetModal(false)}>Cancel</Button>
            <Button 
              className="bg-indigo-600 text-white border-indigo-600"
              onClick={() => {
                const val = Number(budgetInput || 0);
                setState(s=>({ ...s, budgets: { ...s.budgets, [viewMonth]: { ...(s.budgets[viewMonth]||{perCat:{}}), overall: val } } }));
                setShowBudgetModal(false);
              }}
            >
              Save Budget
            </Button>
          </div>
        </div>
      </Modal>
      
      {/* Category Modal */}
      <Modal isOpen={showCategoryModal} onClose={() => setShowCategoryModal(false)} title="Add New Category">
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium mb-2">Category Name</label>
            <Input 
              placeholder="Enter category name" 
              value={newCategory.name}
              onChange={e => setNewCategory(c => ({...c, name: e.target.value}))}
              autoFocus
            />
          </div>
          <div>
            <label className="block text-sm font-medium mb-2">Color</label>
            <div className="flex gap-2 items-center">
              <Input 
                type="color" 
                value={newCategory.color}
                onChange={e => setNewCategory(c => ({...c, color: e.target.value}))}
                className="w-20"
              />
              <Input 
                placeholder="#10b981" 
                value={newCategory.color}
                onChange={e => setNewCategory(c => ({...c, color: e.target.value}))}
              />
            </div>
          </div>
          <div className="flex gap-2 justify-end">
            <Button onClick={() => setShowCategoryModal(false)}>Cancel</Button>
            <Button 
              className="bg-indigo-600 text-white border-indigo-600"
              onClick={() => {
                if (!newCategory.name.trim()) return;
                const id = newCategory.name.toLowerCase().replace(/\s+/g,'-').replace(/[^a-z0-9-]/g, '');
                if (categories.find(c => c.id === id)) {
                  alert('A category with this name already exists');
                  return;
                }
                setState(s=>({ ...s, categories: [...s.categories, { id, name: newCategory.name.trim(), color: newCategory.color }] }));
                setShowCategoryModal(false);
              }}
            >
              Add Category
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}

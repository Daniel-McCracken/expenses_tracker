import React, { useEffect, useMemo, useRef, useState } from "react";
import { motion } from "framer-motion";
import { PieChart, Pie, Cell, Tooltip as ReTooltip, ResponsiveContainer, LineChart, Line, XAxis, YAxis, CartesianGrid, Legend, RadialBarChart, RadialBar } from "recharts";
import { Plus, Upload, Download, Trash2, Search, Wallet, PiggyBank, Tag, Calendar, Edit3, Save, X, Layers, RefreshCcw, BarChart2, Repeat, Clock, Play, Pause, Target, Award, TrendingUp, Home, Plane, Car, Gift, Heart, GripVertical, RotateCcw, Info } from "lucide-react";
import { DndContext, closestCenter, KeyboardSensor, PointerSensor, useSensor, useSensors } from '@dnd-kit/core';
import { arrayMove, SortableContext, sortableKeyboardCoordinates, rectSortingStrategy } from '@dnd-kit/sortable';
import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';

// --- Minimal UI primitives (fallback if shadcn/ui isn't present) ---
// You can replace these with shadcn/ui for a richer look in your own project.
const Button = ({ className = "", ...props }) => (
  <button className={`inline-flex items-center justify-center gap-2 px-3 py-2 rounded-2xl shadow-sm border bg-white hover:bg-gray-50 active:scale-[.99] ${className}`} {...props} />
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
          <Button onClick={onClose} className="h-9 w-9 p-0 hover:bg-gray-100">
            <X className="w-5 h-5"/>
          </Button>
        </div>
        <div className="p-4">
          {children}
        </div>
      </div>
    </div>
  );
};

// Sortable Section Wrapper Component (restore dnd-kit)
const SortableSection = ({ id, children, title, className = "", isActive = false }) => {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging: sortableIsDragging,
  } = useSortable({ id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: sortableIsDragging ? 0.9 : 1,
    willChange: sortableIsDragging ? 'transform' : undefined,
  };

  return (
    <div 
      ref={setNodeRef} 
      style={style} 
      className={`relative group min-w-0 ${sortableIsDragging ? 'z-50 pointer-events-none' : ''} ${isActive ? 'absolute w-0 h-0 overflow-hidden m-0 p-0' : ''} ${className}`}
      {...attributes}
    >
      {/* Drag Handle */}
      <div 
        {...listeners}
        className="absolute -left-2 top-2 z-10 opacity-0 group-hover:opacity-100 transition-opacity cursor-grab active:cursor-grabbing bg-white rounded border shadow-sm p-1"
        title={`Drag to reorder ${title}`}
        aria-label={`Drag handle for ${title} section`}
      >
        <GripVertical className="w-4 h-4 text-gray-400"/>
      </div>
      
      {/* Section Content */}
      <div className={`transition-all duration-200 ${sortableIsDragging ? 'shadow-2xl rotate-1' : ''}`}>
        {children}
      </div>
      
      {/* Drop zone indicator */}
      {sortableIsDragging && (
        <div className="absolute inset-0 border-2 border-dashed border-blue-400 bg-blue-50 rounded-2xl opacity-50 pointer-events-none" />
      )}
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

// Default layout configuration
const DEFAULT_LAYOUT = [
  { id: 'summary-widgets', title: 'Summary Widgets', type: 'summary' },
  { id: 'add-transaction', title: 'Add Transaction', type: 'left' },
  { id: 'categories', title: 'Categories', type: 'left' },
  { id: 'recurring-transactions', title: 'Recurring Transactions', type: 'left' },
  { id: 'savings-goals', title: 'Savings Goals', type: 'left' },
  { id: 'transactions-table', title: 'Transactions Table', type: 'main' },
  { id: 'charts', title: 'Charts', type: 'main' },
  { id: 'category-budgets', title: 'Per-Category Budgets', type: 'main' },
];

function usePersistentState(defaultValue) {
  const [state, setState] = useState(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        // Migrate existing data to include new features if missing
        const migratedState = {
          ...defaultValue,
          ...parsed,
          recurringTransactions: parsed.recurringTransactions || [],
          goals: parsed.goals || [],
          layout: parsed.layout || DEFAULT_LAYOUT
        };
        
        // Smart viewMonth management - auto-update to current month if:
        // 1. The saved viewMonth has no transactions AND
        // 2. The current month is different from saved viewMonth
        const currentMonth = new Date().toISOString().slice(0,7);
        const savedViewMonth = migratedState.viewMonth;
        
        if (savedViewMonth && savedViewMonth !== currentMonth) {
          const transactionsInSavedMonth = migratedState.transactions.filter(t => {
            if (typeof t.date === 'string' && t.date.match(/^\d{4}-\d{2}-\d{2}$/)) {
              return t.date.slice(0, 7) === savedViewMonth;
            }
            const d = new Date(t.date);
            if (isNaN(d.getTime())) return false;
            return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}` === savedViewMonth;
          });
          
          // If no transactions in saved month, auto-advance to current month
          if (transactionsInSavedMonth.length === 0) {
            migratedState.viewMonth = currentMonth;
          }
        }
        
        return migratedState;
      }
      return defaultValue;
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
    recurringTransactions: [], // recurring transaction templates
    goals: [], // savings goals: { id, name, type, targetAmount, currentAmount, deadline, category, color, isCompleted, completedDate }
    layout: DEFAULT_LAYOUT, // dashboard section layout order
    viewMonth: new Date().toISOString().slice(0,7),
    query: "",
  });

  const { transactions, categories, budgets, recurringTransactions = [], goals = [], layout: rawLayout, query, viewMonth } = state;
  
  // Ensure layout is always a valid array
  const layout = Array.isArray(rawLayout) ? rawLayout : DEFAULT_LAYOUT;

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
  const monthKeys = useMemo(() => {
    const keys = Object.keys(byMonth);
    const currentMonth = new Date().toISOString().slice(0,7);
    
    // Always include the current month, even if it has no transactions
    if (!keys.includes(currentMonth)) {
      keys.push(currentMonth);
    }
    
    // Always include the viewMonth, even if it has no transactions
    if (!keys.includes(viewMonth)) {
      keys.push(viewMonth);
    }
    
    return keys.sort();
  }, [byMonth, viewMonth]);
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

  // Goals calculations
  const goalsProgress = useMemo(() => {
    return goals.map(goal => {
      const progress = goal.targetAmount > 0 ? Math.min(100, Math.round((goal.currentAmount / goal.targetAmount) * 100)) : 0;
      const remaining = Math.max(0, goal.targetAmount - goal.currentAmount);
      const isOverdue = goal.deadline && new Date(goal.deadline) < new Date() && !goal.isCompleted;
      const daysLeft = goal.deadline ? Math.ceil((new Date(goal.deadline) - new Date()) / (1000 * 60 * 60 * 24)) : null;
      
      return {
        ...goal,
        progress,
        remaining,
        isOverdue,
        daysLeft
      };
    });
  }, [goals]);

  const totalGoalsTarget = useMemo(() => goals.reduce((sum, goal) => sum + goal.targetAmount, 0), [goals]);
  const totalGoalsSaved = useMemo(() => goals.reduce((sum, goal) => sum + goal.currentAmount, 0), [goals]);
  const completedGoals = useMemo(() => goals.filter(g => g.isCompleted).length, [goals]);

  // --- CRUD ---
  const addTx = (tx) => {
    setState(s => {
      const newState = { ...s, transactions: [{...tx, id: uid()}, ...s.transactions] };
      
      // Auto-switch to the month of the new transaction if it's different from current view
      if (tx.date) {
        let txMonth;
        if (typeof tx.date === 'string' && tx.date.match(/^\d{4}-\d{2}-\d{2}$/)) {
          txMonth = tx.date.slice(0, 7);
        } else {
          const d = new Date(tx.date);
          if (!isNaN(d.getTime())) {
            txMonth = `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}`;
          }
        }
        
        if (txMonth && txMonth !== s.viewMonth) {
          newState.viewMonth = txMonth;
        }
      }
      
      return newState;
    });
  };
  
  const updateTx = (id, patch) => setState(s=>({ ...s, transactions: s.transactions.map(t=>t.id===id?{...t, ...patch}:t) }));
  const deleteTx = (id) => setState(s=>({ ...s, transactions: s.transactions.filter(t=>t.id!==id) }));

  // --- Recurring Transaction Functions ---
  const calculateNextDate = (startDate, frequency, occurrences = 1) => {
    const date = new Date(startDate);
    switch (frequency) {
      case 'daily':
        date.setDate(date.getDate() + occurrences);
        break;
      case 'weekly':
        date.setDate(date.getDate() + (7 * occurrences));
        break;
      case 'monthly':
        date.setMonth(date.getMonth() + occurrences);
        break;
      case 'yearly':
        date.setFullYear(date.getFullYear() + occurrences);
        break;
    }
    return date.toISOString().slice(0, 10);
  };

  const addRecurringTx = (recurringTx) => {
    const newRecurring = {
      ...recurringTx,
      id: uid(),
      nextDate: recurringTx.startDate,
      lastGenerated: null
    };
    setState(s=>({ ...s, recurringTransactions: [...s.recurringTransactions, newRecurring] }));
  };

  const updateRecurringTx = (id, patch) => {
    setState(s=>({ 
      ...s, 
      recurringTransactions: s.recurringTransactions.map(r=>{
        if (r.id === id) {
          // Preserve internal fields while updating form data
          return {
            ...r,
            ...patch,
            // Recalculate nextDate if startDate or frequency changed
            nextDate: (patch.startDate !== r.startDate || patch.frequency !== r.frequency) 
              ? patch.startDate 
              : r.nextDate
          };
        }
        return r;
      })
    }));
  };

  const deleteRecurringTx = (id) => {
    setState(s=>({ ...s, recurringTransactions: s.recurringTransactions.filter(r=>r.id!==id) }));
  };

  // --- Category Management Functions ---
  const deleteCategory = (categoryId) => {
    // Protect essential categories
    if (['other'].includes(categoryId)) {
      alert('This category cannot be deleted.');
      return;
    }

    setState(s => {
      const affectedTransactions = s.transactions.filter(t => t.category === categoryId).length;
      const affectedRecurring = (s.recurringTransactions || []).filter(r => r.category === categoryId).length;

      if (!confirm(`Delete category?\n\nThis will reassign ${affectedTransactions} transaction(s) and ${affectedRecurring} recurring item(s) to "Other".`)) {
        return s;
      }

      // Ensure 'other' exists
      const otherCategory = s.categories.find(c => c.id === 'other') || { id: 'other', name: 'Other', color: '#94a3b8' };
      const categories = [otherCategory, ...s.categories.filter(c => c.id !== 'other' && c.id !== categoryId)];

      // Reassign transactions and recurring to 'other'
      const transactions = s.transactions.map(t => t.category === categoryId ? { ...t, category: 'other' } : t);
      const recurringTransactions = (s.recurringTransactions || []).map(r => r.category === categoryId ? { ...r, category: 'other' } : r);

      // Clean budgets perCat entries across all months
      const budgets = Object.fromEntries(Object.entries(s.budgets || {}).map(([month, cfg]) => {
        const nextPerCat = { ...(cfg.perCat || {}) };
        if (categoryId in nextPerCat) delete nextPerCat[categoryId];
        return [month, { ...cfg, perCat: nextPerCat }];
      }));

      // If current form uses this category, move it to 'other'
      const nextForm = s.form && s.form.category === categoryId ? { ...s.form, category: 'other' } : s.form;

      return { ...s, categories, transactions, recurringTransactions, budgets, form: nextForm };
    });
  };

  // --- Goals Management Functions ---
  const addGoal = (goal) => {
    const newGoal = {
      ...goal,
      id: uid(),
      currentAmount: 0,
      isCompleted: false,
      completedDate: null,
      createdDate: getCurrentDateString()
    };
    setState(s => ({ ...s, goals: [...s.goals, newGoal] }));
  };

  const updateGoal = (id, patch) => {
    setState(s => ({
      ...s,
      goals: s.goals.map(g => {
        if (g.id === id) {
          const updated = { ...g, ...patch };
          // Check if goal is newly completed
          if (!g.isCompleted && updated.currentAmount >= updated.targetAmount) {
            updated.isCompleted = true;
            updated.completedDate = getCurrentDateString();
            // Trigger celebration
            setTimeout(() => showGoalCelebration(updated), 100);
          }
          return updated;
        }
        return g;
      })
    }));
  };

  const deleteGoal = (id) => {
    setState(s => ({ ...s, goals: s.goals.filter(g => g.id !== id) }));
  };

  const contributeToGoal = (goalId, amount) => {
    const goal = goals.find(g => g.id === goalId);
    if (!goal) return;
    
    updateGoal(goalId, { 
      currentAmount: Math.min(goal.targetAmount, goal.currentAmount + amount) 
    });
  };

  const showGoalCelebration = (goal) => {
    // Simple celebration - could be enhanced with more elaborate animations
    alert(`🎉 Congratulations! You've achieved your "${goal.name}" goal of ${currency(goal.targetAmount)}! 🎉`);
  };

  // --- Drag and Drop Sensors ---
  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 8,
      },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  // --- Layout Management Functions ---
  const handleDragEnd = (event) => {
    const { active, over } = event;

    if (active.id !== over?.id) {
      const oldIndex = layout.findIndex((item) => item.id === active.id);
      const newIndex = layout.findIndex((item) => item.id === over.id);
      
      const newLayout = arrayMove(layout, oldIndex, newIndex);
      setState(s => ({ ...s, layout: newLayout }));
    }
  };

  const resetLayout = () => {
    setState(s => ({ ...s, layout: [...DEFAULT_LAYOUT] }));
  };

  // --- Tutorial state ---
  const [showLayoutTutorial, setShowLayoutTutorial] = useState(() => {
    const hasSeenTutorial = localStorage.getItem('budget-tracker-layout-tutorial');
    return !hasSeenTutorial;
  });

  const dismissTutorial = () => {
    localStorage.setItem('budget-tracker-layout-tutorial', 'true');
    setShowLayoutTutorial(false);
  };

  const generateDueTransactions = () => {
    const today = getCurrentDateString();
    const newTransactions = [];
    const updatedRecurring = [];

    for (const recurring of (recurringTransactions || [])) {
      if (!recurring.isActive) {
        updatedRecurring.push(recurring);
        continue;
      }

      if (recurring.endDate && today > recurring.endDate) {
        updatedRecurring.push({...recurring, isActive: false});
        continue;
      }

      if (today >= recurring.nextDate) {
        // Generate transaction
        newTransactions.push({
          id: uid(),
          date: recurring.nextDate,
          description: recurring.description,
          amount: recurring.amount,
          type: recurring.type,
          category: recurring.category,
          tags: ['recurring']
        });

        // Update next date
        const nextDate = calculateNextDate(recurring.nextDate, recurring.frequency);
        updatedRecurring.push({
          ...recurring,
          nextDate,
          lastGenerated: today
        });
      } else {
        updatedRecurring.push(recurring);
      }
    }

    if (newTransactions.length > 0) {
      setState(s=>({ 
        ...s, 
        transactions: [...newTransactions, ...s.transactions],
        recurringTransactions: updatedRecurring
      }));
      return newTransactions.length;
    } else {
      setState(s=>({ ...s, recurringTransactions: updatedRecurring }));
      return 0;
    }
  };

  // --- Auto-generate due transactions ---
  useEffect(() => {
    const count = generateDueTransactions();
    if (count > 0) {
      alert(`Generated ${count} recurring transaction${count !== 1 ? 's' : ''}`);
    }
  }, []); // Run once on component mount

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
  const [showRecurringModal, setShowRecurringModal] = useState(false);
  const [showGoalsModal, setShowGoalsModal] = useState(false);
  const [budgetInput, setBudgetInput] = useState("");
  const [newCategory, setNewCategory] = useState({ name: "", color: "#10b981" });
  const [editingRecurring, setEditingRecurring] = useState(null);
  const [editingGoal, setEditingGoal] = useState(null);
  const [recurringForm, setRecurringForm] = useState({
    description: "",
    amount: "",
    type: "expense",
    category: "groceries",
    frequency: "monthly", // daily, weekly, monthly, yearly
    startDate: getCurrentDateString(),
    endDate: "", // optional
    isActive: true
  });
  const [goalForm, setGoalForm] = useState({
    name: "",
    type: "emergency", // emergency, vacation, general
    targetAmount: "",
    deadline: "",
    category: "savings",
    color: "#10b981"
  });
  
  // --- Goal type configurations ---
  const GOAL_TYPES = {
    emergency: { name: "Emergency Fund", icon: Home, color: "#ef4444", description: "Build your financial safety net" },
    vacation: { name: "Vacation/Travel", icon: Plane, color: "#06b6d4", description: "Save for your dream trip" },
    car: { name: "Vehicle", icon: Car, color: "#8b5cf6", description: "Save for a new car or vehicle expenses" },
    general: { name: "General Savings", icon: PiggyBank, color: "#10b981", description: "General purpose savings goal" },
    gift: { name: "Special Purchase", icon: Gift, color: "#f59e0b", description: "Save for something special" }
  };
  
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
  // Top-level layout now uses a responsive 2-column grid; keep for any nested grids if needed
  const grid = "grid grid-cols-1 md:grid-cols-2 gap-4";

  // --- Section Rendering Function ---
  const renderSection = (sectionConfig) => {
    const { id, title, type } = sectionConfig;

    switch (id) {
      case 'summary-widgets':
  return (
          <SortableSection key={id} id={id} title={title}>
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-5 gap-4 mb-4">
          <Card>
            <CardHeader>
              <div className="flex items-center gap-2 font-medium"><Wallet className="w-5 h-5"/> Total Income</div>
              <div className="text-sm text-gray-500">All time</div>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-semibold">{currency(sums.totalIncome)}</div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <div className="flex items-center gap-2 font-medium"><Trash2 className="w-5 h-5"/> Total Spending</div>
              <div className="text-sm text-gray-500">All time</div>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-semibold">{currency(sums.totalExpense)}</div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <div className="flex items-center gap-2 font-medium"><PiggyBank className="w-5 h-5"/> Balance</div>
              <div className="text-sm text-gray-500">Income - Spending</div>
            </CardHeader>
            <CardContent>
              <div className={`text-2xl font-semibold ${sums.balance>=0?"text-emerald-600":"text-rose-600"}`}>{currency(sums.balance)}</div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <div className="flex items-center gap-2 font-medium"><Calendar className="w-5 h-5"/> {viewMonth} Budget</div>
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
              <Card>
                <CardHeader>
                  <div className="flex items-center gap-2 font-medium"><Target className="w-4 h-4"/> Goals Progress</div>
                  <Button onClick={()=>{
                    setGoalForm({
                      name: "",
                      type: "emergency",
                      targetAmount: "",
                      deadline: "",
                      category: "savings",
                      color: GOAL_TYPES.emergency.color
                    });
                    setEditingGoal(null);
                    setShowGoalsModal(true);
                  }}>Add Goal</Button>
                </CardHeader>
                <CardContent>
                  <div className="space-y-2">
                    <div className="text-2xl font-semibold">{completedGoals}/{goals.length}</div>
                    <div className="text-sm text-gray-600">
                      {currency(totalGoalsSaved)} of {currency(totalGoalsTarget)}
        </div>
                    <div className="w-full bg-gray-200 rounded-full h-2">
                      <div 
                        className="bg-green-500 h-2 rounded-full transition-all duration-300" 
                        style={{width: `${totalGoalsTarget > 0 ? Math.min(100, (totalGoalsSaved / totalGoalsTarget) * 100) : 0}%`}}
                      ></div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          </SortableSection>
        );

      case 'add-transaction':
        return (
          <SortableSection key={id} id={id} title={title}>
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
          </SortableSection>
        );

      case 'categories':
        return (
          <SortableSection key={id} id={id} title={title}>
            <Card>
              <CardHeader>
                <div className="flex items-center gap-2 font-medium"><Layers className="w-8 h-8"/> Categories</div>
                <div className="flex gap-2">
                <Button onClick={()=>{
                  setNewCategory({ name: "", color: "#10b981" });
                  setShowCategoryModal(true);
                }}>Add</Button>
                </div>
              </CardHeader>
              <CardContent>
                <div className="flex flex-wrap gap-2">
                  {categories.map(c => (
                    <div key={c.id} className="flex items-center gap-2 px-2 py-1 rounded-full text-sm border" style={{ background: c.color+"22", borderColor: c.color }}>
                      <span>{c.name}</span>
                      {c.id !== 'other' && (
                        <Button
                          className="p-0 border-rose-300"
                          title={`Delete ${c.name}`}
                          aria-label={`Delete ${c.name} category`}
                          onClick={()=>deleteCategory(c.id)}
                        >
                          <Trash2 className="w-4 h-4"/>
                        </Button>
                      )}
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </SortableSection>
        );

      case 'recurring-transactions':
        return (
          <SortableSection key={id} id={id} title={title}>
            <Card>
              <CardHeader>
                <div className="flex items-center gap-2 font-medium"><Repeat className="w-5 h-5"/> Recurring Transactions</div>
                <Button onClick={()=>{
                  setRecurringForm({
                    description: "",
                    amount: "",
                    type: "expense",
                    category: categories[0]?.id || "groceries",
                    frequency: "monthly",
                    startDate: getCurrentDateString(),
                    endDate: "",
                    isActive: true
                  });
                  setEditingRecurring(null);
                  setShowRecurringModal(true);
                }}>Add</Button>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  {recurringTransactions.length === 0 ? (
                    <div className="text-sm text-gray-500 text-center py-4">
                      No recurring transactions yet
                    </div>
                  ) : (
                    recurringTransactions.map(r => (
                      <div key={r.id} className="flex items-center justify-between p-2 border rounded-lg hover:bg-gray-50">
                        <div className="flex-1 min-w-0">
                          <div className="text-sm font-medium truncate">{r.description}</div>
                          <div className="text-xs text-gray-500">
                            {currency(r.amount)} • {r.frequency} • Next: {r.nextDate}
                          </div>
                        </div>
                        <div className="flex gap-1 ml-2">
                          <Button
                            className="p-0"
                            onClick={() => updateRecurringTx(r.id, { isActive: !r.isActive })}
                            title={r.isActive ? "Pause" : "Resume"}
                          >
                            {r.isActive ? <Pause className="w-6 h-6"/> : <Play className="w-6 h-6"/>}
                          </Button>
                          <Button
                            className="p-0"
                            onClick={() => {
                              setRecurringForm({
                                description: r.description,
                                amount: String(r.amount),
                                type: r.type,
                                category: r.category,
                                frequency: r.frequency,
                                startDate: r.startDate,
                                endDate: r.endDate || "",
                                isActive: r.isActive
                              });
                              setEditingRecurring(r.id);
                              setShowRecurringModal(true);
                            }}
                            title="Edit"
                          >
                            <Edit3 className="w-4 h-4"/>
                          </Button>
                          <Button
                            className="p-0 border-rose-300"
                            onClick={() => deleteRecurringTx(r.id)}
                            title="Delete"
                          >
                            <Trash2 className="w-4 h-4"/>
                          </Button>
                        </div>
                      </div>
                    ))
                  )}
                </div>
                {recurringTransactions.length > 0 && (
                  <div className="mt-3 pt-3 border-t">
                    <Button 
                      onClick={() => {
                        const count = generateDueTransactions();
                        alert(count > 0 ? `Generated ${count} transaction${count !== 1 ? 's' : ''}` : 'No transactions due');
                      }}
                      className="w-full text-sm"
                    >
                      <Clock className="w-4 h-4 mr-2"/>
                      Check for Due Transactions
                    </Button>
                  </div>
                )}
              </CardContent>
            </Card>
          </SortableSection>
        );

      case 'savings-goals':
        return (
          <SortableSection key={id} id={id} title={title}>
            <Card>
              <CardHeader>
                <div className="flex items-center gap-2 font-medium"><Target className="w-5 h-5"/> Savings Goals</div>
                <Button onClick={()=>{
                  setGoalForm({
                    name: "",
                    type: "emergency",
                    targetAmount: "",
                    deadline: "",
                    category: "savings",
                    color: GOAL_TYPES.emergency.color
                  });
                  setEditingGoal(null);
                  setShowGoalsModal(true);
                }}>Add Goal</Button>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {goalsProgress.length === 0 ? (
                    <div className="text-sm text-gray-500 text-center py-4">
                      No savings goals yet. Create your first goal to start tracking your progress!
                    </div>
                  ) : (
                    goalsProgress.map(goal => {
                      const GoalIcon = GOAL_TYPES[goal.type]?.icon || Target;
                      return (
                        <motion.div 
                          key={goal.id} 
                          className={`p-4 rounded-xl border-2 ${goal.isCompleted ? 'bg-green-50 border-green-200' : goal.isOverdue ? 'bg-red-50 border-red-200' : 'bg-white border-gray-200'}`}
                          initial={{ opacity: 0, y: 20 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ duration: 0.3 }}
                        >
                          <div className="flex items-start justify-between mb-3">
                            <div className="flex items-center gap-3">
                              <div 
                                className="w-10 h-10 rounded-full flex items-center justify-center"
                                style={{ backgroundColor: `${goal.color}22`, color: goal.color }}
                              >
                                {goal.isCompleted ? <Award className="w-5 h-5"/> : <GoalIcon className="w-5 h-5"/>}
                              </div>
                              <div>
                                <div className="font-medium">{goal.name}</div>
                                <div className="text-sm text-gray-500">{GOAL_TYPES[goal.type]?.name || goal.type}</div>
                              </div>
                            </div>
                            <div className="flex gap-1">
                              <Button
                                className="h-8 w-8 p-0"
                                onClick={() => {
                                  setGoalForm({
                                    name: goal.name,
                                    type: goal.type,
                                    targetAmount: String(goal.targetAmount),
                                    deadline: goal.deadline || "",
                                    category: goal.category,
                                    color: goal.color
                                  });
                                  setEditingGoal(goal.id);
                                  setShowGoalsModal(true);
                                }}
                                title="Edit Goal"
                              >
                                <Edit3 className="w-4 h-4"/>
                              </Button>
                              <Button
                                className="h-8 w-8 p-0 border-rose-300"
                                onClick={() => deleteGoal(goal.id)}
                                title="Delete Goal"
                              >
                                <Trash2 className="w-4 h-4"/>
                              </Button>
                            </div>
          </div>

                          <div className="space-y-2">
                            <div className="flex justify-between text-sm">
                              <span>{currency(goal.currentAmount)} / {currency(goal.targetAmount)}</span>
                              <span className={`font-medium ${goal.isCompleted ? 'text-green-600' : goal.isOverdue ? 'text-red-600' : 'text-blue-600'}`}>
                                {goal.progress}%
                              </span>
                            </div>
                            
                            <div className="w-full bg-gray-200 rounded-full h-3">
                              <div 
                                className={`h-3 rounded-full transition-all duration-500 ${goal.isCompleted ? 'bg-green-500' : goal.isOverdue ? 'bg-red-500' : 'bg-blue-500'}`}
                                style={{ width: `${goal.progress}%` }}
                              ></div>
                            </div>
                            
                            <div className="flex justify-between items-center text-xs text-gray-600">
                              <span>Remaining: {currency(goal.remaining)}</span>
                              {goal.deadline && (
                                <span className={goal.isOverdue ? 'text-red-600' : goal.daysLeft <= 30 ? 'text-amber-600' : ''}>
                                  {goal.isOverdue ? 'Overdue' : `${goal.daysLeft} days left`}
                                </span>
                              )}
                            </div>
                            
                            {!goal.isCompleted && (
                              <div className="flex gap-2 mt-3">
                                <Input 
                                  type="number" 
                                  step="0.01" 
                                  placeholder="Add amount"
                                  className="flex-1 h-8 text-sm"
                                  onKeyPress={(e) => {
                                    if (e.key === 'Enter') {
                                      const amount = Number(e.target.value);
                                      if (amount > 0) {
                                        contributeToGoal(goal.id, amount);
                                        e.target.value = '';
                                      }
                                    }
                                  }}
                                />
                                <Button 
                                  className="h-8 px-3 text-sm"
                                  onClick={(e) => {
                                    const input = e.target.parentElement.querySelector('input');
                                    const amount = Number(input.value);
                                    if (amount > 0) {
                                      contributeToGoal(goal.id, amount);
                                      input.value = '';
                                    }
                                  }}
                                >
                                  Add
                                </Button>
                              </div>
                            )}
                            
                            {goal.isCompleted && (
                              <div className="flex items-center gap-2 text-green-600 text-sm mt-2">
                                <Award className="w-4 h-4"/>
                                Completed on {goal.completedDate}
                              </div>
                            )}
                          </div>
                        </motion.div>
                      );
                    })
                  )}
                </div>
              </CardContent>
            </Card>
          </SortableSection>
        );

      case 'transactions-table':
        return (
          <SortableSection key={id} id={id} title={title}>
            <Card>
              <CardHeader>
                <div className="flex items-center gap-2 font-medium"><Tag className="w-5 h-5"/> Transactions ({currentMonthTx.length})</div>
                <div className="text-sm text-gray-500">
                  Currently viewing: {viewMonth}
                  {viewMonth !== new Date().toISOString().slice(0,7) && (
                    <span className="ml-2 px-2 py-1 bg-amber-100 text-amber-800 text-xs rounded-full">
                      Historical View
                    </span>
                  )}
                </div>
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
                        <tr key={t.id} className="border-t hover:bg-gray-50">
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
          </SortableSection>
        );

      case 'charts':
        return (
          <SortableSection key={id} id={id} title={title}>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Card className="">
                <CardHeader>
                  <div className="font-medium">Spending by Category ({viewMonth})</div>
                </CardHeader>
                <CardContent>
                  {categoryBreakdown.length ? (
                    <ResponsiveContainer width="100%" height={260}>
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

              <Card className="">
                <CardHeader>
                  <div className="font-medium">Income vs Expense (Trend)</div>
                </CardHeader>
                <CardContent>
                  <ResponsiveContainer width="100%" height={260}>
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
          </SortableSection>
        );

      case 'category-budgets':
        return (
          <SortableSection key={id} id={id} title={title}>
            <Card className="h-auto">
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
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 auto-rows-auto">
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
          </SortableSection>
        );

      default:
        return null;
    }
  };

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
            <div className="flex gap-2">
              <Select value={viewMonth} onChange={e=>setState(s=>({...s, viewMonth: e.target.value}))} className="w-36">
                {monthKeys.map(k=>{
                  const [y,m] = k.split('-');
                  const isCurrentMonth = k === new Date().toISOString().slice(0,7);
                  return <option key={k} value={k}>{MONTHS[Number(m)-1]} {y}{isCurrentMonth ? ' (Current)' : ''}</option>
                })}
              </Select>
        </div>
            <Button onClick={()=>fileInputRef.current?.click()} title="Import CSV" className="h-10 w-10 p-0"><Upload className="w-5 h-5"/></Button>
            <input ref={fileInputRef} type="file" accept=".csv" className="hidden" onChange={e=>e.target.files?.[0] && handleImport(e.target.files[0])}/>
            <Button onClick={handleExport} title="Export CSV" className="h-10 w-10 p-0"><Download className="w-5 h-5"/></Button>
            <Button onClick={resetLayout} title="Reset Dashboard Layout" className="border-amber-300 bg-amber-50 h-10 w-10 p-0">
              <RotateCcw className="w-5 h-5"/>
            </Button>
          </div>
        </div>
      </header>

      {/* Layout Tutorial */}
      {showLayoutTutorial && (
        <motion.div 
          initial={{ opacity: 0, y: -50 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-gradient-to-r from-blue-500 to-purple-600 text-white p-4"
        >
          <div className="max-w-7xl mx-auto flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Info className="w-5 h-5"/>
              <div>
                <div className="font-medium">✨ New Feature: Drag & Drop Layout</div>
                <div className="text-sm opacity-90">Hover over any section and drag the grip handle to reorganize your dashboard!</div>
              </div>
            </div>
            <Button 
              onClick={dismissTutorial}
              className="bg-white/20 border-white/20 text-white hover:bg-white/30"
            >
              Got it!
            </Button>
          </div>
        </motion.div>
      )}

      {/* Global drag file drop */}
      <div onDragOver={(e)=>{e.preventDefault();}} onDrop={(e)=>{
        e.preventDefault();
        if (e.dataTransfer.files?.[0]) handleImport(e.dataTransfer.files[0]);
      }}>

      <main className="max-w-7xl mx-auto p-4">
        <DndContext 
          sensors={sensors}
          collisionDetection={closestCenter}
          onDragEnd={handleDragEnd}
        >
          <SortableContext items={layout.map(item => item.id)} strategy={rectSortingStrategy}>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 md:gap-4 grid-flow-row-dense content-start items-start">
              {layout.map((section) => {
                const span = section.id === 'summary-widgets' ? 'md:col-span-2' : '';
                return (
                  <div key={section.id} className={`${span} min-w-0`}>
                    {renderSection(section)}
                  </div>
                );
              })}
            </div>
          </SortableContext>
        </DndContext>
      </main>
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
              className="bg-indigo-600 text-black border-indigo-600"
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
              className="bg-indigo-600 text-black border-indigo-600"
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
      
      {/* Recurring Transaction Modal */}
      <Modal isOpen={showRecurringModal} onClose={() => setShowRecurringModal(false)} title={editingRecurring ? "Edit Recurring Transaction" : "Add Recurring Transaction"}>
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium mb-2">Description</label>
            <Input 
              placeholder="e.g., Monthly Rent" 
              value={recurringForm.description}
              onChange={e => setRecurringForm(f => ({...f, description: e.target.value}))}
              autoFocus
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium mb-2">Amount</label>
              <Input 
                type="number" 
                step="0.01" 
                placeholder="0.00" 
                value={recurringForm.amount}
                onChange={e => setRecurringForm(f => ({...f, amount: e.target.value}))}
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-2">Type</label>
              <Select value={recurringForm.type} onChange={e => setRecurringForm(f => ({...f, type: e.target.value}))}>
                <option value="expense">Expense</option>
                <option value="income">Income</option>
              </Select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium mb-2">Category</label>
              <Select value={recurringForm.category} onChange={e => setRecurringForm(f => ({...f, category: e.target.value}))}>
                {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
              </Select>
            </div>
            <div>
              <label className="block text-sm font-medium mb-2">Frequency</label>
              <Select value={recurringForm.frequency} onChange={e => setRecurringForm(f => ({...f, frequency: e.target.value}))}>
                <option value="daily">Daily</option>
                <option value="weekly">Weekly</option>
                <option value="monthly">Monthly</option>
                <option value="yearly">Yearly</option>
              </Select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium mb-2">Start Date</label>
              <Input 
                type="date" 
                value={recurringForm.startDate}
                onChange={e => setRecurringForm(f => ({...f, startDate: e.target.value}))}
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-2">End Date (Optional)</label>
              <Input 
                type="date" 
                value={recurringForm.endDate}
                onChange={e => setRecurringForm(f => ({...f, endDate: e.target.value}))}
                placeholder="Leave blank for no end date"
              />
            </div>
          </div>
          <div className="flex gap-2 justify-end">
            <Button onClick={() => {
                  // Reset form when cancelling
                  setRecurringForm({
                    description: "",
                    amount: "",
                    type: "expense",
                    category: categories[0]?.id || "groceries",
                    frequency: "monthly",
                    startDate: getCurrentDateString(),
                    endDate: "",
                    isActive: true
                  });
                  setEditingRecurring(null);
                  setShowRecurringModal(false);
                }}>Cancel</Button>
            <Button 
              className="bg-indigo-600 text-black border-indigo-600"
              onClick={() => {
                // Validate all required fields
                if (!recurringForm.description.trim()) {
                  alert('Please enter a description');
                  return;
                }
                if (!recurringForm.amount || isNaN(Number(recurringForm.amount)) || Number(recurringForm.amount) <= 0) {
                  alert('Please enter a valid amount greater than 0');
                  return;
                }
                if (!recurringForm.startDate) {
                  alert('Please select a start date');
                  return;
                }
                if (!recurringForm.category) {
                  alert('Please select a category');
                  return;
                }
                if (recurringForm.endDate && recurringForm.endDate <= recurringForm.startDate) {
                  alert('End date must be after start date');
                  return;
                }
                
                // Prepare complete recurring transaction data
                const recurringData = {
                  description: recurringForm.description.trim(),
                  amount: Number(recurringForm.amount),
                  type: recurringForm.type,
                  category: recurringForm.category,
                  frequency: recurringForm.frequency,
                  startDate: recurringForm.startDate,
                  endDate: recurringForm.endDate || null,
                  isActive: recurringForm.isActive
                };
                
                if (editingRecurring) {
                  updateRecurringTx(editingRecurring, recurringData);
                } else {
                  addRecurringTx(recurringData);
                }
                
                // Reset form and close modal
                setRecurringForm({
                  description: "",
                  amount: "",
                  type: "expense",
                  category: categories[0]?.id || "groceries",
                  frequency: "monthly",
                  startDate: getCurrentDateString(),
                  endDate: "",
                  isActive: true
                });
                setEditingRecurring(null);
                setShowRecurringModal(false);
              }}
            >
              {editingRecurring ? 'Update' : 'Add'} Recurring Transaction
            </Button>
          </div>
        </div>
      </Modal>
      
      {/* Goals Modal */}
      <Modal isOpen={showGoalsModal} onClose={() => setShowGoalsModal(false)} title={editingGoal ? "Edit Savings Goal" : "Create New Savings Goal"}>
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium mb-2">Goal Name</label>
            <Input 
              placeholder="e.g., Emergency Fund, Vacation to Japan" 
              value={goalForm.name}
              onChange={e => setGoalForm(f => ({...f, name: e.target.value}))}
              autoFocus
            />
          </div>
          
          <div>
            <label className="block text-sm font-medium mb-2">Goal Type</label>
            <div className="grid grid-cols-1 gap-2">
              {Object.entries(GOAL_TYPES).map(([type, config]) => {
                const IconComponent = config.icon;
                return (
                  <div 
                    key={type}
                    className={`p-3 border-2 rounded-xl cursor-pointer transition-all ${goalForm.type === type ? 'border-blue-500 bg-blue-50' : 'border-gray-200 hover:border-gray-300'}`}
                    onClick={() => setGoalForm(f => ({...f, type, color: config.color}))}
                  >
                    <div className="flex items-center gap-3">
                      <div 
                        className="w-8 h-8 rounded-full flex items-center justify-center"
                        style={{ backgroundColor: `${config.color}22`, color: config.color }}
                      >
                        <IconComponent className="w-4 h-4"/>
                      </div>
                      <div>
                        <div className="font-medium">{config.name}</div>
                        <div className="text-sm text-gray-500">{config.description}</div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
          
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium mb-2">Target Amount</label>
              <Input 
                type="number" 
                step="0.01" 
                placeholder="10000.00" 
                value={goalForm.targetAmount}
                onChange={e => setGoalForm(f => ({...f, targetAmount: e.target.value}))}
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-2">Target Date (Optional)</label>
              <Input 
                type="date" 
                value={goalForm.deadline}
                onChange={e => setGoalForm(f => ({...f, deadline: e.target.value}))}
              />
            </div>
          </div>
          
          <div>
            <label className="block text-sm font-medium mb-2">Color</label>
            <div className="flex gap-2 items-center">
              <Input 
                type="color" 
                value={goalForm.color}
                onChange={e => setGoalForm(f => ({...f, color: e.target.value}))}
                className="w-20"
              />
              <Input 
                placeholder="#10b981" 
                value={goalForm.color}
                onChange={e => setGoalForm(f => ({...f, color: e.target.value}))}
              />
            </div>
          </div>
          
          <div className="flex gap-2 justify-end">
            <Button onClick={() => {
              setGoalForm({
                name: "",
                type: "emergency",
                targetAmount: "",
                deadline: "",
                category: "savings",
                color: GOAL_TYPES.emergency.color
              });
              setEditingGoal(null);
              setShowGoalsModal(false);
            }}>Cancel</Button>
            <Button 
              className="bg-indigo-600 text-black border-indigo-600"
              onClick={() => {
                // Validate required fields
                if (!goalForm.name.trim()) {
                  alert('Please enter a goal name');
                  return;
                }
                if (!goalForm.targetAmount || isNaN(Number(goalForm.targetAmount)) || Number(goalForm.targetAmount) <= 0) {
                  alert('Please enter a valid target amount greater than 0');
                  return;
                }
                if (goalForm.deadline && new Date(goalForm.deadline) <= new Date()) {
                  alert('Target date must be in the future');
                  return;
                }
                
                const goalData = {
                  name: goalForm.name.trim(),
                  type: goalForm.type,
                  targetAmount: Number(goalForm.targetAmount),
                  deadline: goalForm.deadline || null,
                  category: goalForm.category,
                  color: goalForm.color
                };
                
                if (editingGoal) {
                  updateGoal(editingGoal, goalData);
                } else {
                  addGoal(goalData);
                }
                
                // Reset form and close modal
                setGoalForm({
                  name: "",
                  type: "emergency",
                  targetAmount: "",
                  deadline: "",
                  category: "savings",
                  color: GOAL_TYPES.emergency.color
                });
                setEditingGoal(null);
                setShowGoalsModal(false);
              }}
            >
              {editingGoal ? 'Update' : 'Create'} Goal
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}

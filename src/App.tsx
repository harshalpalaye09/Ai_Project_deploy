/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import { 
  Wallet, 
  TrendingUp, 
  PieChart as PieChartIcon, 
  MessageSquare, 
  Plus, 
  Trash2, 
  IndianRupee,
  ArrowUpRight,
  ArrowDownRight,
  Target,
  Send,
  Loader2,
  X
} from 'lucide-react';
import { 
  PieChart, 
  Pie, 
  Cell, 
  ResponsiveContainer, 
  Tooltip,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid
} from 'recharts';
import { motion, AnimatePresence } from 'motion/react';
import { getChatResponse } from './services/geminiService';
import { Expense, Budget } from './types';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export default function App() {
  const [income, setIncome] = useState<number>(50000);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [isChatOpen, setIsChatOpen] = useState(false);
  const [chatInput, setChatInput] = useState('');
  const [chatHistory, setChatHistory] = useState<{ role: 'user' | 'model', parts: { text: string }[] }[]>([]);
  const [isTyping, setIsTyping] = useState(false);
  const [newExpense, setNewExpense] = useState({ description: '', amount: 0, category: 'Needs' as Expense['category'] });

  const chatEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [chatHistory]);

  const totalExpenses = expenses.reduce((acc, curr) => acc + curr.amount, 0);
  const remainingBudget = income - totalExpenses;

  const budgetSplit = {
    needs: income * 0.5,
    wants: income * 0.3,
    savings: income * 0.2
  };

  const actualSplit = {
    needs: expenses.filter(e => e.category === 'Needs').reduce((acc, curr) => acc + curr.amount, 0),
    wants: expenses.filter(e => e.category === 'Wants').reduce((acc, curr) => acc + curr.amount, 0),
    savings: expenses.filter(e => e.category === 'Savings').reduce((acc, curr) => acc + curr.amount, 0)
  };

  const chartData = [
    { name: 'Needs', value: actualSplit.needs, color: '#6366f1' },
    { name: 'Wants', value: actualSplit.wants, color: '#f43f5e' },
    { name: 'Savings', value: actualSplit.savings, color: '#10b981' },
    { name: 'Unallocated', value: Math.max(0, income - (actualSplit.needs + actualSplit.wants + actualSplit.savings)), color: '#e2e8f0' }
  ];

  const handleAddExpense = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newExpense.description || newExpense.amount <= 0) return;

    const expense: Expense = {
      id: Date.now().toString(),
      description: newExpense.description,
      amount: newExpense.amount,
      category: newExpense.category,
      date: new Date().toISOString()
    };

    setExpenses([expense, ...expenses]);
    setNewExpense({ description: '', amount: 0, category: 'Needs' });
  };

  const removeExpense = (id: string) => {
    setExpenses(expenses.filter(e => e.id !== id));
  };

  const handleSendMessage = async () => {
    if (!chatInput.trim()) return;

    const userMessage = chatInput;
    setChatInput('');
    const newHistory: { role: 'user' | 'model', parts: { text: string }[] }[] = [
      ...chatHistory,
      { role: 'user', parts: [{ text: userMessage }] }
    ];
    setChatHistory(newHistory);
    setIsTyping(true);

    try {
      // Context for AI
      const context = `My monthly income is ₹${income}. My current expenses are: ${expenses.map(e => `${e.description} (₹${e.amount} - ${e.category})`).join(', ')}. Total spent: ₹${totalExpenses}. Remaining: ₹${remainingBudget}.`;
      const fullPrompt = `${context}\n\nUser Question: ${userMessage}`;
      
      const response = await getChatResponse(fullPrompt, chatHistory);
      setChatHistory([
        ...newHistory,
        { role: 'model', parts: [{ text: response || 'Sorry, I encountered an error.' }] }
      ]);
    } catch (error) {
      console.error(error);
      setChatHistory([
        ...newHistory,
        { role: 'model', parts: [{ text: 'I am having trouble connecting right now. Please try again later.' }] }
      ]);
    } finally {
      setIsTyping(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 pb-20">
      {/* Header */}
      <header className="sticky top-0 z-30 w-full bg-white/80 backdrop-blur-md border-b border-slate-200 px-4 py-4">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-10 h-10 bg-indigo-600 rounded-xl flex items-center justify-center text-white">
              <TrendingUp size={24} />
            </div>
            <h1 className="text-xl font-display font-bold text-slate-900">Artha</h1>
          </div>
          <div className="flex items-center gap-4">
            <div className="hidden sm:flex items-center gap-2 bg-slate-100 px-3 py-1.5 rounded-lg">
              <span className="text-xs font-medium text-slate-500 uppercase tracking-wider">Income</span>
              <div className="flex items-center text-slate-900 font-bold">
                <IndianRupee size={14} />
                <input 
                  type="number" 
                  value={income} 
                  onChange={(e) => setIncome(Number(e.target.value))}
                  className="bg-transparent w-20 outline-none"
                />
              </div>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 py-8 grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Left Column: Stats & Charts */}
        <div className="lg:col-span-8 space-y-8">
          {/* Summary Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <motion.div 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="glass-card p-6"
            >
              <div className="flex items-center justify-between mb-4">
                <div className="p-2 bg-indigo-100 text-indigo-600 rounded-lg">
                  <Wallet size={20} />
                </div>
                <span className="text-xs font-semibold text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded-full">Monthly</span>
              </div>
              <p className="text-sm text-slate-500 mb-1">Total Income</p>
              <h3 className="text-2xl font-bold flex items-center">
                <IndianRupee size={20} />
                {income.toLocaleString('en-IN')}
              </h3>
            </motion.div>

            <motion.div 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 }}
              className="glass-card p-6"
            >
              <div className="flex items-center justify-between mb-4">
                <div className="p-2 bg-rose-100 text-rose-600 rounded-lg">
                  <ArrowUpRight size={20} />
                </div>
                <span className="text-xs font-semibold text-rose-600 bg-rose-50 px-2 py-0.5 rounded-full">Expenses</span>
              </div>
              <p className="text-sm text-slate-500 mb-1">Total Spent</p>
              <h3 className="text-2xl font-bold flex items-center">
                <IndianRupee size={20} />
                {totalExpenses.toLocaleString('en-IN')}
              </h3>
            </motion.div>

            <motion.div 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
              className="glass-card p-6"
            >
              <div className="flex items-center justify-between mb-4">
                <div className="p-2 bg-emerald-100 text-emerald-600 rounded-lg">
                  <ArrowDownRight size={20} />
                </div>
                <span className="text-xs font-semibold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-full">Balance</span>
              </div>
              <p className="text-sm text-slate-500 mb-1">Remaining</p>
              <h3 className="text-2xl font-bold flex items-center">
                <IndianRupee size={20} />
                {remainingBudget.toLocaleString('en-IN')}
              </h3>
            </motion.div>
          </div>

          {/* Budget Breakdown */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            <motion.div 
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              className="glass-card p-6 flex flex-col items-center"
            >
              <h3 className="text-lg font-bold mb-6 self-start flex items-center gap-2">
                <PieChartIcon size={20} className="text-indigo-600" />
                Expense Distribution
              </h3>
              <div className="w-full h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={chartData}
                      cx="50%"
                      cy="50%"
                      innerRadius={60}
                      outerRadius={80}
                      paddingAngle={5}
                      dataKey="value"
                    >
                      {chartData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip 
                      formatter={(value: number) => `₹${value.toLocaleString('en-IN')}`}
                      contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 12px rgba(0,0,0,0.1)' }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="grid grid-cols-2 gap-x-8 gap-y-2 mt-4 w-full">
                {chartData.map((item) => (
                  <div key={item.name} className="flex items-center gap-2">
                    <div className="w-3 h-3 rounded-full" style={{ backgroundColor: item.color }} />
                    <span className="text-sm text-slate-600">{item.name}</span>
                  </div>
                ))}
              </div>
            </motion.div>

            <motion.div 
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: 0.1 }}
              className="glass-card p-6"
            >
              <h3 className="text-lg font-bold mb-6 flex items-center gap-2">
                <Target size={20} className="text-indigo-600" />
                50-30-20 Rule Target
              </h3>
              <div className="space-y-6">
                <div>
                  <div className="flex justify-between text-sm mb-2">
                    <span className="font-medium text-slate-700">Needs (50%)</span>
                    <span className="text-slate-500">₹{actualSplit.needs} / ₹{budgetSplit.needs}</span>
                  </div>
                  <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
                    <motion.div 
                      initial={{ width: 0 }}
                      animate={{ width: `${Math.min(100, (actualSplit.needs / budgetSplit.needs) * 100)}%` }}
                      className={cn(
                        "h-full rounded-full transition-all",
                        actualSplit.needs > budgetSplit.needs ? "bg-rose-500" : "bg-indigo-500"
                      )}
                    />
                  </div>
                </div>
                <div>
                  <div className="flex justify-between text-sm mb-2">
                    <span className="font-medium text-slate-700">Wants (30%)</span>
                    <span className="text-slate-500">₹{actualSplit.wants} / ₹{budgetSplit.wants}</span>
                  </div>
                  <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
                    <motion.div 
                      initial={{ width: 0 }}
                      animate={{ width: `${Math.min(100, (actualSplit.wants / budgetSplit.wants) * 100)}%` }}
                      className={cn(
                        "h-full rounded-full transition-all",
                        actualSplit.wants > budgetSplit.wants ? "bg-rose-500" : "bg-rose-500"
                      )}
                    />
                  </div>
                </div>
                <div>
                  <div className="flex justify-between text-sm mb-2">
                    <span className="font-medium text-slate-700">Savings (20%)</span>
                    <span className="text-slate-500">₹{actualSplit.savings} / ₹{budgetSplit.savings}</span>
                  </div>
                  <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
                    <motion.div 
                      initial={{ width: 0 }}
                      animate={{ width: `${Math.min(100, (actualSplit.savings / budgetSplit.savings) * 100)}%` }}
                      className="h-full bg-emerald-500 rounded-full transition-all"
                    />
                  </div>
                </div>
              </div>
              <p className="mt-6 text-xs text-slate-500 italic">
                * Based on your income of ₹{income.toLocaleString('en-IN')}
              </p>
            </motion.div>
          </div>

          {/* Recent Expenses */}
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="glass-card overflow-hidden"
          >
            <div className="p-6 border-b border-slate-100 flex items-center justify-between">
              <h3 className="text-lg font-bold">Recent Expenses</h3>
              <button 
                onClick={() => setExpenses([])}
                className="text-xs text-slate-400 hover:text-rose-500 transition-colors"
              >
                Clear All
              </button>
            </div>
            <div className="max-h-[400px] overflow-y-auto">
              {expenses.length === 0 ? (
                <div className="p-12 text-center text-slate-400">
                  <div className="w-16 h-16 bg-slate-100 rounded-full flex items-center justify-center mx-auto mb-4">
                    <Plus size={24} />
                  </div>
                  <p>No expenses added yet. Start by adding one below.</p>
                </div>
              ) : (
                <table className="w-full text-left border-collapse">
                  <thead className="bg-slate-50 text-xs text-slate-500 uppercase tracking-wider">
                    <tr>
                      <th className="px-6 py-3 font-semibold">Description</th>
                      <th className="px-6 py-3 font-semibold">Category</th>
                      <th className="px-6 py-3 font-semibold text-right">Amount</th>
                      <th className="px-6 py-3 font-semibold text-center">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {expenses.map((expense) => (
                      <tr key={expense.id} className="hover:bg-slate-50 transition-colors">
                        <td className="px-6 py-4">
                          <p className="font-medium text-slate-900">{expense.description}</p>
                          <p className="text-xs text-slate-400">{new Date(expense.date).toLocaleDateString()}</p>
                        </td>
                        <td className="px-6 py-4">
                          <span className={cn(
                            "text-[10px] font-bold uppercase px-2 py-1 rounded-full",
                            expense.category === 'Needs' && "bg-indigo-50 text-indigo-600",
                            expense.category === 'Wants' && "bg-rose-50 text-rose-600",
                            expense.category === 'Savings' && "bg-emerald-50 text-emerald-600"
                          )}>
                            {expense.category}
                          </span>
                        </td>
                        <td className="px-6 py-4 text-right font-bold text-slate-900">
                          ₹{expense.amount.toLocaleString('en-IN')}
                        </td>
                        <td className="px-6 py-4 text-center">
                          <button 
                            onClick={() => removeExpense(expense.id)}
                            className="p-1.5 text-slate-300 hover:text-rose-500 hover:bg-rose-50 rounded-lg transition-all"
                          >
                            <Trash2 size={16} />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </motion.div>
        </div>

        {/* Right Column: Add Expense & AI Assistant */}
        <div className="lg:col-span-4 space-y-8">
          {/* Add Expense Form */}
          <motion.div 
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            className="glass-card p-6"
          >
            <h3 className="text-lg font-bold mb-6 flex items-center gap-2">
              <Plus size={20} className="text-indigo-600" />
              Add Expense
            </h3>
            <form onSubmit={handleAddExpense} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-500 uppercase mb-1">Description</label>
                <input 
                  type="text" 
                  placeholder="e.g. Rent, Groceries, Netflix"
                  value={newExpense.description}
                  onChange={(e) => setNewExpense({ ...newExpense, description: e.target.value })}
                  className="w-full bg-slate-100 border-none rounded-xl px-4 py-3 text-sm focus:ring-2 focus:ring-indigo-500 outline-none transition-all"
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-500 uppercase mb-1">Amount (₹)</label>
                  <input 
                    type="number" 
                    placeholder="0"
                    value={newExpense.amount || ''}
                    onChange={(e) => setNewExpense({ ...newExpense, amount: Number(e.target.value) })}
                    className="w-full bg-slate-100 border-none rounded-xl px-4 py-3 text-sm focus:ring-2 focus:ring-indigo-500 outline-none transition-all"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-500 uppercase mb-1">Category</label>
                  <select 
                    value={newExpense.category}
                    onChange={(e) => setNewExpense({ ...newExpense, category: e.target.value as Expense['category'] })}
                    className="w-full bg-slate-100 border-none rounded-xl px-4 py-3 text-sm focus:ring-2 focus:ring-indigo-500 outline-none transition-all appearance-none"
                  >
                    <option value="Needs">Needs</option>
                    <option value="Wants">Wants</option>
                    <option value="Savings">Savings</option>
                  </select>
                </div>
              </div>
              <button 
                type="submit"
                className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-3 rounded-xl shadow-lg shadow-indigo-200 transition-all flex items-center justify-center gap-2"
              >
                <Plus size={18} />
                Add Record
              </button>
            </form>
          </motion.div>

          {/* AI Assistant Preview */}
          <motion.div 
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.1 }}
            className="glass-card p-6 bg-indigo-600 text-white"
          >
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 bg-white/20 rounded-xl flex items-center justify-center">
                <MessageSquare size={20} />
              </div>
              <div>
                <h3 className="font-bold">Artha AI</h3>
                <p className="text-xs text-indigo-100">Your Personal Finance Guide</p>
              </div>
            </div>
            <p className="text-sm text-indigo-50 mb-6 leading-relaxed">
              Ask me about your budget split, investment ideas for ₹5,000, or how to save more on your current salary.
            </p>
            <button 
              onClick={() => setIsChatOpen(true)}
              className="w-full bg-white text-indigo-600 font-bold py-3 rounded-xl hover:bg-indigo-50 transition-all"
            >
              Start Chatting
            </button>
          </motion.div>
        </div>
      </main>

      {/* Chat Modal */}
      <AnimatePresence>
        {isChatOpen && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm"
          >
            <motion.div 
              initial={{ scale: 0.9, opacity: 0, y: 20 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.9, opacity: 0, y: 20 }}
              className="bg-white w-full max-w-2xl h-[80vh] rounded-3xl shadow-2xl flex flex-col overflow-hidden"
            >
              {/* Chat Header */}
              <div className="p-6 border-b border-slate-100 flex items-center justify-between bg-indigo-600 text-white">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-white/20 rounded-xl flex items-center justify-center">
                    <MessageSquare size={20} />
                  </div>
                  <div>
                    <h3 className="font-bold">Artha AI Assistant</h3>
                    <p className="text-xs text-indigo-100">Online • Indian Finance Expert</p>
                  </div>
                </div>
                <button 
                  onClick={() => setIsChatOpen(false)}
                  className="p-2 hover:bg-white/10 rounded-lg transition-all"
                >
                  <X size={20} />
                </button>
              </div>

              {/* Chat Messages */}
              <div className="flex-1 overflow-y-auto p-6 space-y-6 bg-slate-50">
                {chatHistory.length === 0 && (
                  <div className="h-full flex flex-col items-center justify-center text-center space-y-4">
                    <div className="w-16 h-16 bg-indigo-100 text-indigo-600 rounded-full flex items-center justify-center">
                      <TrendingUp size={32} />
                    </div>
                    <div>
                      <h4 className="font-bold text-slate-900">How can I help you today?</h4>
                      <p className="text-sm text-slate-500 max-w-xs mx-auto">
                        Ask about SIPs, FDs, or how to manage your ₹{income} income better.
                      </p>
                    </div>
                    <div className="flex flex-wrap justify-center gap-2">
                      {["How should I split my income?", "Where should I invest ₹5000?", "Is 50-30-20 rule good for me?"].map((q) => (
                        <button 
                          key={q}
                          onClick={() => setChatInput(q)}
                          className="text-xs bg-white border border-slate-200 px-3 py-2 rounded-full hover:border-indigo-500 hover:text-indigo-600 transition-all"
                        >
                          {q}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
                
                {chatHistory.map((msg, i) => (
                  <div 
                    key={i} 
                    className={cn(
                      "flex flex-col max-w-[85%]",
                      msg.role === 'user' ? "ml-auto items-end" : "mr-auto items-start"
                    )}
                  >
                    <div className={cn(
                      "px-4 py-3 rounded-2xl text-sm leading-relaxed",
                      msg.role === 'user' 
                        ? "bg-indigo-600 text-white rounded-tr-none" 
                        : "bg-white border border-slate-200 text-slate-800 rounded-tl-none shadow-sm"
                    )}>
                      <div className="whitespace-pre-wrap">
                        {msg.parts[0].text}
                      </div>
                    </div>
                    <span className="text-[10px] text-slate-400 mt-1 uppercase font-bold tracking-widest">
                      {msg.role === 'user' ? 'You' : 'Artha AI'}
                    </span>
                  </div>
                ))}
                
                {isTyping && (
                  <div className="flex flex-col items-start mr-auto max-w-[85%]">
                    <div className="bg-white border border-slate-200 px-4 py-3 rounded-2xl rounded-tl-none shadow-sm flex items-center gap-2">
                      <Loader2 size={16} className="animate-spin text-indigo-600" />
                      <span className="text-sm text-slate-500">Artha is thinking...</span>
                    </div>
                  </div>
                )}
                <div ref={chatEndRef} />
              </div>

              {/* Chat Input */}
              <div className="p-4 bg-white border-t border-slate-100">
                <div className="flex items-center gap-2 bg-slate-100 rounded-2xl px-4 py-2 focus-within:ring-2 focus-within:ring-indigo-500 transition-all">
                  <input 
                    type="text" 
                    placeholder="Type your financial question..."
                    value={chatInput}
                    onChange={(e) => setChatInput(e.target.value)}
                    onKeyPress={(e) => e.key === 'Enter' && handleSendMessage()}
                    className="flex-1 bg-transparent border-none outline-none py-2 text-sm"
                  />
                  <button 
                    onClick={handleSendMessage}
                    disabled={!chatInput.trim() || isTyping}
                    className="p-2 bg-indigo-600 text-white rounded-xl hover:bg-indigo-700 disabled:opacity-50 disabled:hover:bg-indigo-600 transition-all"
                  >
                    <Send size={18} />
                  </button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Mobile Floating Action Button */}
      <button 
        onClick={() => setIsChatOpen(true)}
        className="fixed bottom-6 right-6 w-14 h-14 bg-indigo-600 text-white rounded-full shadow-xl shadow-indigo-200 flex items-center justify-center hover:scale-110 transition-all sm:hidden"
      >
        <MessageSquare size={24} />
      </button>
    </div>
  );
}

import React, { useState, useEffect } from 'react';
import { api } from '../lib/api';
import { 
  Folder, 
  Plus, 
  Trash2, 
  Eye, 
  EyeOff, 
  BookOpen, 
  PlusCircle, 
  MinusCircle, 
  Search,
  Loader2
} from 'lucide-react';
import toast from 'react-hot-toast';

interface Collection {
  id: string;
  name: string;
  description: string;
  is_shared: boolean;
  created_at: string;
  question_count?: number;
}

interface Question {
  id: string;
  title: string;
  difficulty: 'easy' | 'medium' | 'hard' | 'very_hard';
}

export default function Collections() {
  const [loading, setLoading] = useState(true);
  const [collections, setCollections] = useState<Collection[]>([]);
  const [selectedCol, setSelectedCol] = useState<Collection | null>(null);
  const [colQuestions, setColQuestions] = useState<Question[]>([]);
  const [bankQuestions, setBankQuestions] = useState<Question[]>([]);
  
  // Create collection state
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [isShared, setIsShared] = useState(false);
  const [creating, setCreating] = useState(false);

  // Search bank state
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    fetchCollections();
    fetchBankQuestions();
  }, []);

  useEffect(() => {
    if (selectedCol) {
      fetchCollectionQuestions(selectedCol.id);
    }
  }, [selectedCol]);

  const fetchCollections = async () => {
    try {
      setLoading(true);
      const res = await api.get('/collections');
      if (res.data.success) {
        setCollections(res.data.data);
      }
    } catch (err) {
      toast.error('Failed to load collections');
    } finally {
      setLoading(false);
    }
  };

  const fetchBankQuestions = async () => {
    try {
      const res = await api.get('/questions');
      if (res.data.success) {
        setBankQuestions(res.data.data.questions || res.data.data);
      }
    } catch (err) {}
  };

  const fetchCollectionQuestions = async (id: string) => {
    try {
      const res = await api.get(`/collections/${id}/questions`);
      if (res.data.success) {
        setColQuestions(res.data.data);
      }
    } catch (err) {
      toast.error('Failed to load collection questions');
    }
  };

  const handleCreateCollection = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    setCreating(true);
    try {
      const res = await api.post('/collections', {
        name,
        description,
        isShared
      });
      if (res.data.success) {
        toast.success('Collection created');
        setName('');
        setDescription('');
        setIsShared(false);
        fetchCollections();
      }
    } catch (err) {
      toast.error('Failed to create collection');
    } finally {
      setCreating(false);
    }
  };

  const handleDeleteCollection = async (id: string) => {
    if (!confirm('Are you sure you want to delete this collection?')) return;
    try {
      const res = await api.delete(`/collections/${id}`);
      if (res.data.success) {
        toast.success('Collection deleted');
        if (selectedCol?.id === id) setSelectedCol(null);
        fetchCollections();
      }
    } catch (err) {
      toast.error('Failed to delete collection');
    }
  };

  const handleAddQuestion = async (questionId: string) => {
    if (!selectedCol) return;
    try {
      const res = await api.post(`/collections/${selectedCol.id}/questions`, {
        questionId
      });
      if (res.data.success) {
        toast.success('Question added to collection');
        fetchCollectionQuestions(selectedCol.id);
        fetchCollections(); // refresh counts
      }
    } catch (err) {
      toast.error('Question already in collection or add failed');
    }
  };

  const handleRemoveQuestion = async (questionId: string) => {
    if (!selectedCol) return;
    try {
      const res = await api.delete(`/collections/${selectedCol.id}/questions/${questionId}`);
      if (res.data.success) {
        toast.success('Question removed from collection');
        fetchCollectionQuestions(selectedCol.id);
        fetchCollections(); // refresh counts
      }
    } catch (err) {
      toast.error('Failed to remove question');
    }
  };

  const filteredBank = bankQuestions.filter(q => 
    q.title?.toLowerCase().includes(searchQuery.toLowerCase()) &&
    !colQuestions.some(cq => cq.id === q.id)
  );

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Loader2 className="animate-spin text-primary h-12 w-12" />
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6 max-w-7xl mx-auto w-full">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-100">Question Collections</h2>
          <p className="text-xs text-slate-400 mt-0.5">Organize coding questions into custom bundles</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left pane: Collections listing & Add form */}
        <div className="space-y-6 lg:col-span-1">
          {/* Add form */}
          <div className="glass-card p-5 space-y-4">
            <h3 className="text-sm font-bold text-slate-200 flex items-center gap-2">
              <Plus className="h-4 w-4 text-indigo-400" />
              Create Collection
            </h3>
            <form onSubmit={handleCreateCollection} className="space-y-3">
              <div className="space-y-1">
                <label className="text-[10px] text-slate-400 font-bold uppercase">Name</label>
                <input 
                  type="text" 
                  value={name}
                  onChange={e => setName(e.target.value)}
                  placeholder="e.g. Array Basics"
                  className="input-field text-xs bg-dark-300 border-border"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[10px] text-slate-400 font-bold uppercase">Description</label>
                <textarea 
                  value={description}
                  onChange={e => setDescription(e.target.value)}
                  placeholder="Topic objectives or description..."
                  rows={2}
                  className="input-field text-xs bg-dark-300 border-border"
                />
              </div>
              <div className="flex items-center gap-2 pt-1">
                <input 
                  type="checkbox" 
                  id="isShared"
                  checked={isShared}
                  onChange={e => setIsShared(e.target.checked)}
                  className="rounded border-border text-primary focus:ring-primary/40 bg-dark-300"
                />
                <label htmlFor="isShared" className="text-xs text-slate-300 select-none">Share with other staff</label>
              </div>
              <button 
                type="submit" 
                disabled={creating}
                className="btn-primary text-xs w-full py-2"
              >
                {creating ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : 'Create'}
              </button>
            </form>
          </div>

          {/* Listing */}
          <div className="glass-card p-5 space-y-4">
            <h3 className="text-sm font-bold text-slate-200">Your Collections</h3>
            <div className="space-y-2.5 max-h-[350px] overflow-y-auto pr-1">
              {collections.length === 0 ? (
                <p className="text-xs text-slate-500 italic text-center py-6">No collections created yet.</p>
              ) : (
                collections.map(col => (
                  <div 
                    key={col.id} 
                    onClick={() => setSelectedCol(col)}
                    className={`p-3 rounded-xl border flex items-center justify-between cursor-pointer transition ${
                      selectedCol?.id === col.id 
                        ? 'bg-indigo-950/20 border-indigo-500/35 text-indigo-300' 
                        : 'bg-dark-300/40 border-border hover:bg-dark-200/40 text-slate-300'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <div className={`p-2 rounded-lg ${selectedCol?.id === col.id ? 'bg-indigo-600 text-white' : 'bg-dark-400 text-slate-400'}`}>
                        <Folder className="h-4 w-4" />
                      </div>
                      <div>
                        <h4 className="text-xs font-bold text-slate-200">{col.name}</h4>
                        <span className="text-[9px] text-slate-500">
                          {col.question_count || 0} questions · {col.is_shared ? 'Shared' : 'Private'}
                        </span>
                      </div>
                    </div>
                    <button 
                      onClick={(e) => {
                        e.stopPropagation();
                        handleDeleteCollection(col.id);
                      }}
                      className="p-1 text-slate-500 hover:text-red-400 transition"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>

        {/* Right pane: Collection Detail and Question Bank search */}
        <div className="lg:col-span-2 space-y-6">
          {!selectedCol ? (
            <div className="glass-card p-8 text-center flex flex-col items-center justify-center min-h-[300px]">
              <Folder className="h-12 w-12 text-slate-600 mb-3" />
              <h3 className="font-bold text-slate-300 text-sm">No Collection Selected</h3>
              <p className="text-xs text-slate-500 mt-1">Select a question collection from the left pane to manage its items.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Collection Questions */}
              <div className="glass-card p-5 space-y-4">
                <div className="border-b border-border pb-2">
                  <h3 className="text-sm font-extrabold text-indigo-400">{selectedCol.name}</h3>
                  <p className="text-[10px] text-slate-400 mt-0.5 leading-relaxed">{selectedCol.description || 'No description.'}</p>
                </div>
                
                <div className="space-y-2 max-h-[400px] overflow-y-auto pr-1">
                  {colQuestions.length === 0 ? (
                    <p className="text-xs text-slate-500 italic text-center py-6">This collection is empty.</p>
                  ) : (
                    colQuestions.map((q, idx) => (
                      <div key={q.id} className="bg-dark-200/60 border border-border p-2.5 rounded-lg flex items-center justify-between text-xs">
                        <span className="font-medium text-slate-300 truncate max-w-[160px] flex gap-2">
                          <span className="text-slate-500 font-mono">{idx + 1}.</span>
                          {q.title}
                        </span>
                        <div className="flex items-center gap-2">
                          <span className={`badge-${q.difficulty} text-[9px] px-1.5`}>
                            {q.difficulty}
                          </span>
                          <button 
                            onClick={() => handleRemoveQuestion(q.id)}
                            className="p-1 text-slate-500 hover:text-red-400 transition"
                          >
                            <MinusCircle className="h-4 w-4" />
                          </button>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>

              {/* Question Bank search */}
              <div className="glass-card p-5 space-y-4">
                <h3 className="text-sm font-bold text-slate-200">Add Questions</h3>
                <div className="relative">
                  <Search className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-slate-500" />
                  <input 
                    type="text" 
                    placeholder="Search master bank..."
                    value={searchQuery}
                    onChange={e => setSearchQuery(e.target.value)}
                    className="input-field text-xs pl-8 bg-dark-300 border-border py-2"
                  />
                </div>

                <div className="space-y-2 max-h-[350px] overflow-y-auto pr-1">
                  {filteredBank.length === 0 ? (
                    <p className="text-xs text-slate-500 italic text-center py-6">No matching questions found.</p>
                  ) : (
                    filteredBank.map(q => (
                      <div key={q.id} className="bg-dark-300/40 border border-border/60 p-2.5 rounded-lg flex items-center justify-between text-xs hover:bg-dark-300/80 transition">
                        <span className="font-medium text-slate-300 truncate max-w-[160px]">{q.title}</span>
                        <div className="flex items-center gap-2">
                          <span className={`badge-${q.difficulty} text-[9px] px-1.5`}>
                            {q.difficulty}
                          </span>
                          <button 
                            onClick={() => handleAddQuestion(q.id)}
                            className="p-1 text-indigo-400 hover:text-indigo-300 transition"
                          >
                            <PlusCircle className="h-4 w-4" />
                          </button>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

import React, { useState, useEffect, useRef } from 'react';
import { api } from '../lib/api';
import { 
  Plus, 
  Search, 
  Filter, 
  Edit, 
  Copy, 
  History, 
  Download, 
  Upload, 
  X, 
  Trash2, 
  Check, 
  AlertTriangle,
  Code2,
  FileJson,
  PlusCircle
} from 'lucide-react';

interface TestCase {
  input: string;
  expectedOutput: string;
  isHidden: boolean;
}

interface QuestionVersion {
  version: number;
  updatedAt: string;
  author: string;
  changeSummary: string;
}

interface Question {
  id: string;
  title: string;
  category: string;
  difficulty: 'easy' | 'medium' | 'hard' | 'very-hard';
  points: number;
  description: string;
  timeLimit: number; // in seconds
  memoryLimit: number; // in MB
  testCases: TestCase[];
  versions: QuestionVersion[];
}

const QuestionBank: React.FC = () => {
  const [questions, setQuestions] = useState<Question[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Filtering states
  const [searchTerm, setSearchTerm] = useState('');
  const [diffFilter, setDiffFilter] = useState('all');
  const [categoryFilter, setCategoryFilter] = useState('all');

  // Form Modal states
  const [showFormModal, setShowFormModal] = useState(false);
  const [editingQuestionId, setEditingQuestionId] = useState<string | null>(null);
  const [formTitle, setFormTitle] = useState('');
  const [formCategory, setFormCategory] = useState('');
  const [formDifficulty, setFormDifficulty] = useState<'easy' | 'medium' | 'hard' | 'very-hard'>('easy');
  const [formPoints, setFormPoints] = useState(100);
  const [formDesc, setFormDesc] = useState('');
  const [formTimeLimit, setFormTimeLimit] = useState(1);
  const [formMemoryLimit, setFormMemoryLimit] = useState(256);
  const [formTestCases, setFormTestCases] = useState<TestCase[]>([{ input: '', expectedOutput: '', isHidden: false }]);
  const [formChangeSummary, setFormChangeSummary] = useState('');

  // Version History Modal states
  const [showHistoryModal, setShowHistoryModal] = useState(false);
  const [historyVersions, setHistoryVersions] = useState<QuestionVersion[]>([]);
  const [historyTitle, setHistoryTitle] = useState('');

  const fileInputRef = useRef<HTMLInputElement>(null);

  const fetchData = async () => {
    setLoading(true);
    try {
      const defaultQuestions: Question[] = [
        {
          id: 'q-1',
          title: 'Binary Search',
          category: 'Arrays & Search',
          difficulty: 'easy',
          points: 100,
          description: 'Write a function that takes a sorted array of integers and a target element, and returns the index of target. If target is not found, return -1.\n\n### Input\n`nums = [-1,0,3,5,9,12]`, `target = 9`\n\n### Output\n`4`',
          timeLimit: 1,
          memoryLimit: 256,
          testCases: [
            { input: '[-1,0,3,5,9,12]\n9', expectedOutput: '4', isHidden: false },
            { input: '[-1,0,3,5,9,12]\n2', expectedOutput: '-1', isHidden: false },
            { input: '[1,3,5,7,9]\n5', expectedOutput: '2', isHidden: true }
          ],
          versions: [
            { version: 2, updatedAt: '2026-06-15T10:00', author: 'prof_sharma', changeSummary: 'Updated private test case data' },
            { version: 1, updatedAt: '2026-06-10T14:30', author: 'prof_sharma', changeSummary: 'Initial authoring' }
          ]
        },
        {
          id: 'q-2',
          title: 'Merge Intervals',
          category: 'Arrays',
          difficulty: 'medium',
          points: 200,
          description: 'Given an array of intervals where `intervals[i] = [start, end]`, merge all overlapping intervals and return an array of the non-overlapping intervals.',
          timeLimit: 1.5,
          memoryLimit: 256,
          testCases: [
            { input: '[[1,3],[2,6],[8,10],[15,18]]', expectedOutput: '[[1,6],[8,10],[15,18]]', isHidden: false }
          ],
          versions: [
            { version: 1, updatedAt: '2026-06-12T09:00', author: 'prof_sharma', changeSummary: 'Initial authoring' }
          ]
        }
      ];

      try {
        const res = await api.get('/staff/questions');
        setQuestions(res.data.questions || defaultQuestions);
      } catch (apiErr) {
        console.log('Skipping API questions list call, using fallback datasets');
        setQuestions(defaultQuestions);
      }
    } catch (err) {
      setError('Could not retrieve questions.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleCreateOrUpdate = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!formTitle || !formCategory || !formDesc) {
      alert('Please fill in all core fields.');
      return;
    }

    const payload = {
      title: formTitle,
      category: formCategory,
      difficulty: formDifficulty,
      points: Number(formPoints),
      description: formDesc,
      timeLimit: Number(formTimeLimit),
      memoryLimit: Number(formMemoryLimit),
      testCases: formTestCases,
      changeSummary: formChangeSummary || (editingQuestionId ? 'Updated question details' : 'Initial setup')
    };

    try {
      if (editingQuestionId) {
        // Edit flow
        try {
          await api.put(`/staff/questions/${editingQuestionId}`, payload);
        } catch (apiErr) {
          console.log('API update skipped');
        }

        setQuestions(prev => prev.map(q => {
          if (q.id === editingQuestionId) {
            const nextVersion = q.versions[0] ? q.versions[0].version + 1 : 1;
            const newVersionLog: QuestionVersion = {
              version: nextVersion,
              updatedAt: new Date().toISOString(),
              author: 'prof_sharma',
              changeSummary: payload.changeSummary
            };
            return {
              ...q,
              ...payload,
              versions: [newVersionLog, ...q.versions]
            };
          }
          return q;
        }));
      } else {
        // Create flow
        let newQuestion: Question;
        const newId = `q-${Date.now()}`;
        
        try {
          const res = await api.post('/staff/questions', payload);
          newQuestion = res.data.question;
        } catch (apiErr) {
          console.log('API create question skipped, inserting mock locally');
          newQuestion = {
            id: newId,
            ...payload,
            versions: [{
              version: 1,
              updatedAt: new Date().toISOString(),
              author: 'prof_sharma',
              changeSummary: payload.changeSummary
            }]
          };
        }

        setQuestions(prev => [newQuestion, ...prev]);
      }

      setShowFormModal(false);
      resetForm();
    } catch (err) {
      alert('Failed to save question.');
    }
  };

  const handleEditClick = (q: Question) => {
    setEditingQuestionId(q.id);
    setFormTitle(q.title);
    setFormCategory(q.category);
    setFormDifficulty(q.difficulty);
    setFormPoints(q.points);
    setFormDesc(q.description);
    setFormTimeLimit(q.timeLimit);
    setFormMemoryLimit(q.memoryLimit);
    setFormTestCases(q.testCases.map(tc => ({ ...tc })));
    setFormChangeSummary('');
    setShowFormModal(true);
  };

  const handleDuplicate = async (question: Question) => {
    const duplicatedPayload = {
      title: `${question.title} (Copy)`,
      category: question.category,
      difficulty: question.difficulty,
      points: question.points,
      description: question.description,
      timeLimit: question.timeLimit,
      memoryLimit: question.memoryLimit,
      testCases: question.testCases.map(tc => ({ ...tc })),
      changeSummary: `Duplicated from "${question.title}"`
    };

    try {
      let insertedCopy: Question;
      try {
        const res = await api.post('/staff/questions', duplicatedPayload);
        insertedCopy = res.data.question;
      } catch (err) {
        console.log('API duplicate skipped, duplicating locally');
        insertedCopy = {
          id: `q-${Date.now()}`,
          ...duplicatedPayload,
          versions: [{
            version: 1,
            updatedAt: new Date().toISOString(),
            author: 'prof_sharma',
            changeSummary: 'Duplicated creation'
          }]
        };
      }

      setQuestions(prev => [insertedCopy, ...prev]);
    } catch (err) {
      alert('Failed to duplicate question');
    }
  };

  const handleVersionClick = (q: Question) => {
    setHistoryTitle(q.title);
    setHistoryVersions(q.versions);
    setShowHistoryModal(true);
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this question from the bank?')) return;
    
    try {
      await api.delete(`/staff/questions/${id}`);
    } catch (err) {
      console.log('API delete skipped');
    }
    setQuestions(prev => prev.filter(q => q.id !== id));
  };

  const resetForm = () => {
    setEditingQuestionId(null);
    setFormTitle('');
    setFormCategory('');
    setFormDifficulty('easy');
    setFormPoints(100);
    setFormDesc('');
    setFormTimeLimit(1);
    setFormMemoryLimit(256);
    setFormTestCases([{ input: '', expectedOutput: '', isHidden: false }]);
    setFormChangeSummary('');
  };

  // Test Case Builder Actions
  const handleAddTestCase = () => {
    setFormTestCases(prev => [...prev, { input: '', expectedOutput: '', isHidden: false }]);
  };

  const handleRemoveTestCase = (index: number) => {
    if (formTestCases.length === 1) return;
    setFormTestCases(prev => prev.filter((_, i) => i !== index));
  };

  const handleTestCaseChange = (index: number, field: keyof TestCase, value: any) => {
    setFormTestCases(prev => prev.map((tc, i) => i === index ? { ...tc, [field]: value } : tc));
  };

  // Export to JSON
  const handleExportJSON = () => {
    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(questions, null, 2));
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute("href", dataStr);
    downloadAnchor.setAttribute("download", `crt_question_bank_export_${Date.now()}.json`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
  };

  // Import JSON File
  const handleImportTrigger = () => {
    fileInputRef.current?.click();
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const fileReader = new FileReader();
    const files = e.target.files;
    if (!files || files.length === 0) return;

    fileReader.readAsText(files[0], "UTF-8");
    fileReader.onload = async (event) => {
      try {
        const parsed = JSON.parse(event.target?.result as string);
        const importedList = Array.isArray(parsed) ? parsed : [parsed];
        
        // Sanitize check
        const sanitized: Question[] = importedList.map((item: any, idx: number) => ({
          id: item.id || `q-imported-${Date.now()}-${idx}`,
          title: item.title || 'Untitled Question',
          category: item.category || 'General',
          difficulty: item.difficulty || 'easy',
          points: Number(item.points) || 100,
          description: item.description || '',
          timeLimit: Number(item.timeLimit) || 1,
          memoryLimit: Number(item.memoryLimit) || 256,
          testCases: Array.isArray(item.testCases) ? item.testCases : [],
          versions: Array.isArray(item.versions) ? item.versions : [{
            version: 1,
            updatedAt: new Date().toISOString(),
            author: 'system_import',
            changeSummary: 'Bulk upload import'
          }]
        }));

        try {
          await api.post('/staff/questions/import', { questions: sanitized });
        } catch (apiErr) {
          console.log('API bulk import skipped');
        }

        setQuestions(prev => [...sanitized, ...prev]);
        alert(`Successfully imported ${sanitized.length} questions!`);
      } catch (err) {
        alert('Invalid file format. Please upload a valid JSON array of questions.');
      }
    };
  };

  // Filter logic
  const filteredQuestions = questions.filter(q => {
    const matchesSearch = q.title.toLowerCase().includes(searchTerm.toLowerCase()) || 
                          q.category.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesDiff = diffFilter === 'all' || q.difficulty === diffFilter;
    
    // Extract unique categories for dropdown filter
    const matchesCat = categoryFilter === 'all' || q.category === categoryFilter;

    return matchesSearch && matchesDiff && matchesCat;
  });

  const uniqueCategories = Array.from(new Set(questions.map(q => q.category)));

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-100">Question Bank</h1>
          <p className="text-sm text-slate-400 font-sans">Author problems, configure compile parameters, and import collections</p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <input
            type="file"
            ref={fileInputRef}
            onChange={handleFileUpload}
            accept=".json"
            className="hidden"
          />
          <button 
            onClick={handleImportTrigger}
            className="btn-secondary text-xs"
            title="Import questions from JSON"
          >
            <Upload className="w-3.5 h-3.5" /> Import JSON
          </button>
          <button 
            onClick={handleExportJSON}
            className="btn-secondary text-xs"
            title="Export full bank to JSON"
          >
            <Download className="w-3.5 h-3.5" /> Export Bank
          </button>
          <button 
            onClick={() => {
              resetForm();
              setShowFormModal(true);
            }}
            className="btn-primary text-xs"
          >
            <Plus className="w-3.5 h-3.5" /> Create Question
          </button>
        </div>
      </div>

      {/* Filter panel */}
      <div className="bg-slate-900 border border-border p-4 rounded-xl flex flex-col sm:flex-row gap-4 items-center justify-between">
        <div className="relative w-full sm:flex-1">
          <Search className="w-4 h-4 text-slate-500 absolute left-3 top-2.5" />
          <input
            type="text"
            placeholder="Search problems by name or tag..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="input-field pl-9 text-sm"
          />
        </div>

        <div className="flex gap-2 w-full sm:w-auto items-center">
          <div className="flex-1 sm:flex-initial">
            <select
              value={diffFilter}
              onChange={(e) => setDiffFilter(e.target.value)}
              className="input-field py-1.5 text-xs pr-6"
            >
              <option value="all">All Difficulties</option>
              <option value="easy">Easy</option>
              <option value="medium">Medium</option>
              <option value="hard">Hard</option>
              <option value="very-hard">Very Hard</option>
            </select>
          </div>

          <div className="flex-1 sm:flex-initial">
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="input-field py-1.5 text-xs pr-6"
            >
              <option value="all">All Categories</option>
              {uniqueCategories.map(cat => (
                <option key={cat} value={cat}>{cat}</option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Questions table list */}
      <div className="bg-slate-900 border border-border rounded-xl p-5">
        {loading ? (
          <div className="flex justify-center py-10">
            <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-primary"></div>
          </div>
        ) : filteredQuestions.length === 0 ? (
          <div className="text-center py-12 text-slate-500 text-sm">
            No questions available matching filters. Click "Create Question" to make one.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm border-collapse">
              <thead>
                <tr className="border-b border-border/80 text-slate-400">
                  <th className="pb-3 font-semibold">Title</th>
                  <th className="pb-3 font-semibold">Category</th>
                  <th className="pb-3 font-semibold">Difficulty</th>
                  <th className="pb-3 font-semibold">Points</th>
                  <th className="pb-3 font-semibold">Revisions</th>
                  <th className="pb-3 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/40">
                {filteredQuestions.map((q) => (
                  <tr key={q.id} className="text-slate-300">
                    <td className="py-3 font-medium text-slate-200">{q.title}</td>
                    <td className="py-3">{q.category}</td>
                    <td className="py-3 capitalize">
                      <span className={
                        q.difficulty === 'easy' ? 'badge-easy' :
                        q.difficulty === 'medium' ? 'badge-medium' :
                        q.difficulty === 'hard' ? 'badge-hard' : 'badge-very-hard'
                      }>
                        {q.difficulty}
                      </span>
                    </td>
                    <td className="py-3 font-bold text-indigo-400">{q.points}</td>
                    <td className="py-3">
                      <button 
                        onClick={() => handleVersionClick(q)}
                        className="text-xs text-slate-400 hover:text-white flex items-center gap-1 bg-dark-200 px-2 py-0.5 rounded border border-border"
                      >
                        <History className="w-3 h-3" /> v{q.versions[0]?.version || 1}
                      </button>
                    </td>
                    <td className="py-3 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          onClick={() => handleEditClick(q)}
                          className="p-1 hover:text-white text-slate-400 transition-colors"
                          title="Edit"
                        >
                          <Edit className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleDuplicate(q)}
                          className="p-1 hover:text-white text-slate-400 transition-colors"
                          title="Duplicate"
                        >
                          <Copy className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleDelete(q.id)}
                          className="p-1 hover:text-rose-400 text-slate-400 transition-colors"
                          title="Delete"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Create / Edit Question Modal */}
      {showFormModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-background/80 backdrop-blur-sm overflow-y-auto">
          <div className="bg-card border border-border p-6 rounded-2xl w-full max-w-3xl shadow-2xl relative my-8 animate-slide-up">
            <button 
              onClick={() => {
                setShowFormModal(false);
                resetForm();
              }}
              className="absolute top-4 right-4 text-slate-400 hover:text-white"
            >
              <X className="w-5 h-5" />
            </button>
            
            <h3 className="text-lg font-bold text-slate-100 mb-2">
              {editingQuestionId ? `Edit Question: ${formTitle}` : 'Create Question'}
            </h3>
            <p className="text-xs text-slate-400 mb-6">Specify description text, inputs, limits, and scoring test cases.</p>

            <form onSubmit={handleCreateOrUpdate} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">Problem Title</label>
                  <input
                    type="text"
                    value={formTitle}
                    onChange={(e) => setFormTitle(e.target.value)}
                    placeholder="e.g. Find Prime Factors"
                    className="input-field text-sm"
                    required
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">Category / Tag</label>
                  <input
                    type="text"
                    value={formCategory}
                    onChange={(e) => setFormCategory(e.target.value)}
                    placeholder="e.g. Arrays, Dynamic Programming"
                    className="input-field text-sm"
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">Difficulty</label>
                  <select
                    value={formDifficulty}
                    onChange={(e) => setFormDifficulty(e.target.value as any)}
                    className="input-field text-sm"
                  >
                    <option value="easy">Easy</option>
                    <option value="medium">Medium</option>
                    <option value="hard">Hard</option>
                    <option value="very-hard">Very Hard</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">Points Weight</label>
                  <input
                    type="number"
                    value={formPoints}
                    onChange={(e) => setFormPoints(Number(e.target.value))}
                    className="input-field text-sm"
                    min={10}
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">Description (Supports Markdown)</label>
                <textarea
                  value={formDesc}
                  onChange={(e) => setFormDesc(e.target.value)}
                  placeholder="Enter details here..."
                  className="input-field text-sm font-mono h-32 resize-none"
                  required
                />
              </div>

              {/* Resource Limits */}
              <div className="grid grid-cols-2 gap-4 p-4 bg-dark-200 border border-border rounded-xl">
                <div>
                  <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">Time Limit (Seconds)</label>
                  <input
                    type="number"
                    value={formTimeLimit}
                    onChange={(e) => setFormTimeLimit(Number(e.target.value))}
                    step="0.1"
                    className="input-field text-sm bg-dark-100"
                    min={0.1}
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">Memory Limit (MB)</label>
                  <input
                    type="number"
                    value={formMemoryLimit}
                    onChange={(e) => setFormMemoryLimit(Number(e.target.value))}
                    className="input-field text-sm bg-dark-100"
                    min={16}
                    required
                  />
                </div>
              </div>

              {/* Test Case Builder */}
              <div className="space-y-3">
                <div className="flex justify-between items-center">
                  <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider">Test Case Builder</label>
                  <button
                    type="button"
                    onClick={handleAddTestCase}
                    className="text-xs text-primary hover:text-primary-hover flex items-center gap-1 font-semibold"
                  >
                    <PlusCircle className="w-3.5 h-3.5" /> Add Test Case
                  </button>
                </div>

                <div className="space-y-3 max-h-48 overflow-y-auto pr-1">
                  {formTestCases.map((tc, index) => (
                    <div key={index} className="flex flex-col sm:flex-row gap-3 items-start sm:items-center p-3 bg-dark-200 border border-border/80 rounded-lg">
                      <div className="flex-1 w-full">
                        <input
                          type="text"
                          value={tc.input}
                          onChange={(e) => handleTestCaseChange(index, 'input', e.target.value)}
                          placeholder="Input (stdin)"
                          className="input-field text-xs bg-dark-100 font-mono"
                          required
                        />
                      </div>
                      <div className="flex-1 w-full">
                        <input
                          type="text"
                          value={tc.expectedOutput}
                          onChange={(e) => handleTestCaseChange(index, 'expectedOutput', e.target.value)}
                          placeholder="Expected Output"
                          className="input-field text-xs bg-dark-100 font-mono"
                          required
                        />
                      </div>
                      <div className="flex items-center gap-2 mt-2 sm:mt-0">
                        <label className="flex items-center gap-1 text-xs text-slate-400 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={tc.isHidden}
                            onChange={(e) => handleTestCaseChange(index, 'isHidden', e.target.checked)}
                            className="rounded border-border text-primary focus:ring-primary bg-dark-100"
                          />
                          Private
                        </label>
                        <button
                          type="button"
                          onClick={() => handleRemoveTestCase(index)}
                          className="text-rose-400 hover:text-rose-300 p-1 disabled:opacity-30"
                          disabled={formTestCases.length === 1}
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Version revision comments */}
              <div>
                <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">Revision Summary / Edit Comment</label>
                <input
                  type="text"
                  value={formChangeSummary}
                  onChange={(e) => setFormChangeSummary(e.target.value)}
                  placeholder="e.g. Adjusted time limits, fixed grammar in instructions"
                  className="input-field text-sm"
                />
              </div>

              <div className="flex gap-3 justify-end pt-2 border-t border-border/40">
                <button
                  type="button"
                  onClick={() => {
                    setShowFormModal(false);
                    resetForm();
                  }}
                  className="btn-secondary text-xs"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn-primary text-xs font-bold"
                >
                  Save Question
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Version History Modal */}
      {showHistoryModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-background/80 backdrop-blur-sm">
          <div className="bg-card border border-border p-6 rounded-2xl w-full max-w-md shadow-2xl relative animate-slide-up">
            <button 
              onClick={() => setShowHistoryModal(false)}
              className="absolute top-4 right-4 text-slate-400 hover:text-white"
            >
              <X className="w-5 h-5" />
            </button>
            <h3 className="text-lg font-bold text-slate-100 mb-1">Version Revision History</h3>
            <p className="text-xs text-slate-400 mb-5">{historyTitle}</p>

            <div className="space-y-4 max-h-[300px] overflow-y-auto pr-1">
              {historyVersions.map((ver) => (
                <div key={ver.version} className="border-b border-border/40 pb-3 last:border-0 last:pb-0">
                  <div className="flex justify-between items-center">
                    <span className="text-xs font-bold text-indigo-400 bg-indigo-500/10 px-2 py-0.5 rounded border border-indigo-500/20">
                      Version {ver.version}
                    </span>
                    <span className="text-[10px] text-slate-500">
                      {new Date(ver.updatedAt).toLocaleString()}
                    </span>
                  </div>
                  <p className="text-xs text-slate-200 mt-2 font-medium">Changed by: {ver.author}</p>
                  <p className="text-xs text-slate-400 mt-1 italic">"{ver.changeSummary}"</p>
                </div>
              ))}
              {historyVersions.length === 0 && (
                <p className="text-slate-500 text-center text-xs py-6">No revision details documented.</p>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default QuestionBank;

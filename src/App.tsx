import React, { useState, useEffect } from 'react';
import { 
  Plus, 
  Search, 
  Shield, 
  Key, 
  Eye, 
  EyeOff, 
  Copy, 
  Trash2, 
  Edit3, 
  LogOut, 
  User, 
  ExternalLink,
  Lock,
  Unlock,
  Check,
  AlertCircle,
  Smartphone,
  Monitor,
  Menu,
  X,
  Filter
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  signInWithPopup, 
  GoogleAuthProvider, 
  onAuthStateChanged, 
  signOut, 
  User as FirebaseUser 
} from 'firebase/auth';
import { 
  collection, 
  addDoc, 
  updateDoc, 
  deleteDoc, 
  doc, 
  onSnapshot, 
  query, 
  orderBy, 
  serverTimestamp,
  setDoc,
  getDoc
} from 'firebase/firestore';
import { auth, db } from './lib/firebase';
import { encrypt, decrypt } from './lib/crypto';
import { cn } from './lib/utils';

// --- Types ---

interface PasswordEntry {
  id: string;
  title: string;
  url: string;
  username: string;
  encryptedPassword: string;
  category: string;
  createdAt: any;
  updatedAt: any;
}

// --- Components ---

const Auth = () => {
  const handleLogin = async () => {
    const provider = new GoogleAuthProvider();
    try {
      await signInWithPopup(auth, provider);
    } catch (error) {
      console.error('Login failed:', error);
    }
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-gray-50 p-4">
      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="google-card p-8 max-w-md w-full text-center"
      >
        <div className="flex justify-center mb-6">
          <div className="p-4 bg-blue-50 rounded-full">
            <Shield className="w-12 h-12 text-blue-600" />
          </div>
        </div>
        <h1 className="text-3xl font-bold mb-2">G-Pass Manager</h1>
        <p className="text-gray-600 mb-8">
          Your secure vault for all your passwords. Encrypted, searchable, and synced across all your devices.
        </p>
        <button onClick={handleLogin} className="google-button w-full flex items-center justify-center gap-3">
          <img src="https://www.google.com/favicon.ico" alt="Google" className="w-5 h-5" />
          Sign in with Google
        </button>
        <div className="mt-8 flex justify-center gap-4 text-gray-400">
          <Smartphone className="w-5 h-5" />
          <Monitor className="w-5 h-5" />
        </div>
      </motion.div>
    </div>
  );
};

const MasterPasswordModal = ({ onSetKey }: { onSetKey: (key: string) => void }) => {
  const [key, setKey] = useState('');
  const [show, setShow] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (key.length >= 8) {
      onSetKey(key);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <motion.div 
        initial={{ scale: 0.9, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        className="google-card p-8 max-w-md w-full"
      >
        <div className="flex items-center gap-3 mb-6">
          <Key className="w-8 h-8 text-blue-600" />
          <h2 className="text-2xl font-bold">Master Key</h2>
        </div>
        <p className="text-gray-600 mb-6">
          Enter your master password to unlock your vault. This key is used to encrypt and decrypt your passwords locally. It is never stored on our servers.
        </p>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="relative">
            <input
              type={show ? "text" : "password"}
              value={key}
              onChange={(e) => setKey(e.target.value)}
              placeholder="Enter Master Password"
              className="google-input pr-12"
              autoFocus
            />
            <button 
              type="button"
              onClick={() => setShow(!show)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
            >
              {show ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
            </button>
          </div>
          {key.length > 0 && key.length < 8 && (
            <p className="text-red-500 text-sm flex items-center gap-1">
              <AlertCircle className="w-4 h-4" />
              Must be at least 8 characters
            </p>
          )}
          <button 
            type="submit" 
            disabled={key.length < 8}
            className="google-button w-full"
          >
            Unlock Vault
          </button>
        </form>
      </motion.div>
    </div>
  );
};

const PasswordForm = ({ 
  entry, 
  onClose, 
  masterKey 
}: { 
  entry?: PasswordEntry | null, 
  onClose: () => void, 
  masterKey: string 
}) => {
  const [title, setTitle] = useState(entry?.title || '');
  const [url, setUrl] = useState(entry?.url || '');
  const [username, setUsername] = useState(entry?.username || '');
  const [password, setPassword] = useState(entry ? decrypt(entry.encryptedPassword, masterKey) : '');
  const [category, setCategory] = useState(entry?.category || 'Other');
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!auth.currentUser) return;

    setLoading(true);
    const encryptedPassword = encrypt(password, masterKey);
    const data = {
      title,
      url,
      username,
      encryptedPassword,
      category,
      updatedAt: serverTimestamp(),
    };

    try {
      if (entry) {
        await updateDoc(doc(db, `users/${auth.currentUser.uid}/passwords`, entry.id), data);
      } else {
        await addDoc(collection(db, `users/${auth.currentUser.uid}/passwords`), {
          ...data,
          createdAt: serverTimestamp(),
        });
      }
      onClose();
    } catch (error) {
      console.error('Save failed:', error);
    } finally {
      setLoading(false);
    }
  };

  const generatePassword = () => {
    const charset = "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789!@#$%^&*()_+";
    let retVal = "";
    for (let i = 0; i < 16; ++i) {
      retVal += charset.charAt(Math.floor(Math.random() * charset.length));
    }
    setPassword(retVal);
  };

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <motion.div 
        initial={{ scale: 0.9, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        className="google-card p-6 max-w-lg w-full"
      >
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-2xl font-bold">{entry ? 'Edit Password' : 'Add New Password'}</h2>
          <button onClick={onClose} className="p-2 hover:bg-gray-100 rounded-full">
            <X className="w-6 h-6" />
          </button>
        </div>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1">
              <label className="text-sm font-medium text-gray-700">Service Name</label>
              <input
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Google, Netflix"
                className="google-input"
              />
            </div>
            <div className="space-y-1">
              <label className="text-sm font-medium text-gray-700">Category</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="google-input"
              >
                <option>Social</option>
                <option>Work</option>
                <option>Finance</option>
                <option>Entertainment</option>
                <option>Other</option>
              </select>
            </div>
          </div>
          <div className="space-y-1">
            <label className="text-sm font-medium text-gray-700">Website URL</label>
            <input
              type="url"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="https://example.com"
              className="google-input"
            />
          </div>
          <div className="space-y-1">
            <label className="text-sm font-medium text-gray-700">Username / Email</label>
            <input
              required
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="username@example.com"
              className="google-input"
            />
          </div>
          <div className="space-y-1">
            <div className="flex justify-between items-center">
              <label className="text-sm font-medium text-gray-700">Password</label>
              <button 
                type="button" 
                onClick={generatePassword}
                className="text-xs text-blue-600 hover:underline font-medium"
              >
                Generate Secure Password
              </button>
            </div>
            <div className="relative">
              <input
                required
                type={showPassword ? "text" : "password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Password"
                className="google-input pr-12"
              />
              <button 
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
              >
                {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
              </button>
            </div>
          </div>
          <div className="flex gap-3 pt-4">
            <button type="button" onClick={onClose} className="google-button-outline flex-1">
              Cancel
            </button>
            <button type="submit" disabled={loading} className="google-button flex-1">
              {loading ? 'Saving...' : 'Save Password'}
            </button>
          </div>
        </form>
      </motion.div>
    </div>
  );
};

const PasswordCard = ({ 
  entry, 
  masterKey, 
  onEdit, 
  onDelete 
}: { 
  entry: PasswordEntry, 
  masterKey: string, 
  onEdit: () => void, 
  onDelete: () => Promise<void> | void,
  key?: string
}) => {
  const [showPassword, setShowPassword] = useState(false);
  const [copied, setCopied] = useState(false);
  const password = decrypt(entry.encryptedPassword, masterKey);

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <motion.div 
      layout
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.95 }}
      className="google-card p-5 group"
    >
      <div className="flex justify-between items-start mb-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-blue-50 rounded-lg flex items-center justify-center text-blue-600 font-bold text-lg">
            {entry.title[0].toUpperCase()}
          </div>
          <div>
            <h3 className="font-semibold text-lg">{entry.title}</h3>
            <span className="text-xs px-2 py-0.5 bg-gray-100 text-gray-600 rounded-full">
              {entry.category}
            </span>
          </div>
        </div>
        <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
          <button onClick={onEdit} className="p-2 hover:bg-gray-100 rounded-full text-gray-500">
            <Edit3 className="w-4 h-4" />
          </button>
          <button onClick={onDelete} className="p-2 hover:bg-red-50 rounded-full text-red-500">
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      </div>

      <div className="space-y-3">
        <div className="flex items-center justify-between text-sm">
          <span className="text-gray-500">Username</span>
          <div className="flex items-center gap-2">
            <span className="font-medium">{entry.username}</span>
            <button onClick={() => copyToClipboard(entry.username)} className="text-gray-400 hover:text-blue-600">
              <Copy className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="flex items-center justify-between text-sm">
          <span className="text-gray-500">Password</span>
          <div className="flex items-center gap-2">
            <span className="font-mono font-medium">
              {showPassword ? password : '••••••••'}
            </span>
            <div className="flex gap-1">
              <button 
                onClick={() => setShowPassword(!showPassword)} 
                className="text-gray-400 hover:text-blue-600"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
              <button onClick={() => copyToClipboard(password)} className="text-gray-400 hover:text-blue-600">
                {copied ? <Check className="w-4 h-4 text-green-500" /> : <Copy className="w-4 h-4" />}
              </button>
            </div>
          </div>
        </div>

        {entry.url && (
          <div className="pt-2 border-t border-gray-100 mt-2">
            <a 
              href={entry.url} 
              target="_blank" 
              rel="noopener noreferrer"
              className="text-xs text-blue-600 hover:underline flex items-center gap-1"
            >
              <ExternalLink className="w-3 h-3" />
              {new URL(entry.url).hostname}
            </a>
          </div>
        )}
      </div>
    </motion.div>
  );
};

export default function App() {
  const [user, setUser] = useState<FirebaseUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [masterKey, setMasterKey] = useState<string | null>(null);
  const [passwords, setPasswords] = useState<PasswordEntry[]>([]);
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingEntry, setEditingEntry] = useState<PasswordEntry | null>(null);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (u) => {
      setUser(u);
      setLoading(false);
      if (u) {
        // Sync user profile
        setDoc(doc(db, 'users', u.uid), {
          email: u.email,
          displayName: u.displayName,
          photoURL: u.photoURL,
          createdAt: serverTimestamp(),
        }, { merge: true });
      }
    });
    return () => unsubscribe();
  }, []);

  useEffect(() => {
    if (!user || !masterKey) return;

    const q = query(
      collection(db, `users/${user.uid}/passwords`),
      orderBy('createdAt', 'desc')
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const data = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as PasswordEntry[];
      setPasswords(data);
    });

    return () => unsubscribe();
  }, [user, masterKey]);

  const filteredPasswords = passwords.filter(p => {
    const matchesSearch = p.title.toLowerCase().includes(search.toLowerCase()) || 
                          p.username.toLowerCase().includes(search.toLowerCase()) ||
                          p.url.toLowerCase().includes(search.toLowerCase());
    const matchesCategory = categoryFilter === 'All' || p.category === categoryFilter;
    return matchesSearch && matchesCategory;
  });

  const handleDelete = async (id: string) => {
    if (!user) return;
    if (window.confirm('Are you sure you want to delete this password?')) {
      try {
        await deleteDoc(doc(db, `users/${user.uid}/passwords`, id));
      } catch (error) {
        console.error('Delete failed:', error);
      }
    }
  };

  const handleLogout = () => {
    signOut(auth);
    setMasterKey(null);
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <motion.div 
          animate={{ rotate: 360 }}
          transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
        >
          <Shield className="w-12 h-12 text-blue-600" />
        </motion.div>
      </div>
    );
  }

  if (!user) return <Auth />;
  if (!masterKey) return <MasterPasswordModal onSetKey={setMasterKey} />;

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      {/* Header */}
      <header className="bg-white border-b border-gray-200 sticky top-0 z-30 px-4 md:px-8 py-3">
        <div className="max-w-7xl mx-auto flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <button 
              onClick={() => setIsSidebarOpen(true)}
              className="p-2 hover:bg-gray-100 rounded-full md:hidden"
            >
              <Menu className="w-6 h-6" />
            </button>
            <div className="flex items-center gap-2">
              <Shield className="w-8 h-8 text-blue-600" />
              <h1 className="text-xl font-bold hidden sm:block">G-Pass</h1>
            </div>
          </div>

          <div className="flex-1 max-w-2xl relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
            <input
              type="text"
              placeholder="Search passwords..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="google-input pl-10 bg-gray-100 border-none focus:bg-white focus:ring-2"
            />
          </div>

          <div className="flex items-center gap-3">
            <div className="hidden md:flex items-center gap-2 mr-2">
              <div className="text-right">
                <p className="text-sm font-medium leading-none">{user.displayName}</p>
                <p className="text-xs text-gray-500">{user.email}</p>
              </div>
              <img src={user.photoURL || ''} alt="" className="w-8 h-8 rounded-full border border-gray-200" />
            </div>
            <button onClick={handleLogout} className="p-2 hover:bg-red-50 rounded-full text-red-500" title="Logout">
              <LogOut className="w-6 h-6" />
            </button>
          </div>
        </div>
      </header>

      <div className="flex-1 flex max-w-7xl mx-auto w-full">
        {/* Sidebar (Desktop) */}
        <aside className="hidden md:block w-64 p-6 space-y-6">
          <button 
            onClick={() => { setEditingEntry(null); setIsFormOpen(true); }}
            className="google-button w-full flex items-center justify-center gap-2 py-3 shadow-lg"
          >
            <Plus className="w-5 h-5" />
            Add Password
          </button>

          <nav className="space-y-1">
            <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2 px-3">Categories</p>
            {['All', 'Social', 'Work', 'Finance', 'Entertainment', 'Other'].map(cat => (
              <button
                key={cat}
                onClick={() => setCategoryFilter(cat)}
                className={cn(
                  "w-full text-left px-3 py-2 rounded-lg transition-colors flex items-center justify-between",
                  categoryFilter === cat ? "bg-blue-50 text-blue-600 font-medium" : "text-gray-600 hover:bg-gray-100"
                )}
              >
                {cat}
                {categoryFilter === cat && <Check className="w-4 h-4" />}
              </button>
            ))}
          </nav>

          <div className="pt-6 border-t border-gray-200">
            <div className="bg-blue-50 p-4 rounded-xl">
              <div className="flex items-center gap-2 text-blue-700 mb-2">
                <Lock className="w-4 h-4" />
                <span className="text-sm font-semibold">Vault Locked</span>
              </div>
              <p className="text-xs text-blue-600">Your data is encrypted locally using AES-256.</p>
            </div>
          </div>
        </aside>

        {/* Mobile Sidebar Overlay */}
        <AnimatePresence>
          {isSidebarOpen && (
            <>
              <motion.div 
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => setIsSidebarOpen(false)}
                className="fixed inset-0 bg-black/50 z-40 md:hidden"
              />
              <motion.aside 
                initial={{ x: -280 }}
                animate={{ x: 0 }}
                exit={{ x: -280 }}
                className="fixed top-0 left-0 bottom-0 w-72 bg-white z-50 p-6 shadow-2xl md:hidden"
              >
                <div className="flex justify-between items-center mb-8">
                  <div className="flex items-center gap-2">
                    <Shield className="w-8 h-8 text-blue-600" />
                    <h1 className="text-xl font-bold">G-Pass</h1>
                  </div>
                  <button onClick={() => setIsSidebarOpen(false)} className="p-2 hover:bg-gray-100 rounded-full">
                    <X className="w-6 h-6" />
                  </button>
                </div>
                <button 
                  onClick={() => { setEditingEntry(null); setIsFormOpen(true); setIsSidebarOpen(false); }}
                  className="google-button w-full flex items-center justify-center gap-2 py-3 mb-8"
                >
                  <Plus className="w-5 h-5" />
                  Add Password
                </button>
                <nav className="space-y-1">
                  <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2 px-3">Categories</p>
                  {['All', 'Social', 'Work', 'Finance', 'Entertainment', 'Other'].map(cat => (
                    <button
                      key={cat}
                      onClick={() => { setCategoryFilter(cat); setIsSidebarOpen(false); }}
                      className={cn(
                        "w-full text-left px-3 py-2 rounded-lg transition-colors flex items-center justify-between",
                        categoryFilter === cat ? "bg-blue-50 text-blue-600 font-medium" : "text-gray-600 hover:bg-gray-100"
                      )}
                    >
                      {cat}
                    </button>
                  ))}
                </nav>
              </motion.aside>
            </>
          )}
        </AnimatePresence>

        {/* Main Content */}
        <main className="flex-1 p-4 md:p-8">
          <div className="flex justify-between items-center mb-6">
            <h2 className="text-2xl font-bold text-gray-800">
              {categoryFilter === 'All' ? 'All Passwords' : `${categoryFilter} Passwords`}
              <span className="ml-2 text-sm font-normal text-gray-500">({filteredPasswords.length})</span>
            </h2>
            <div className="md:hidden">
              <button 
                onClick={() => { setEditingEntry(null); setIsFormOpen(true); }}
                className="p-3 bg-blue-600 text-white rounded-full shadow-lg"
              >
                <Plus className="w-6 h-6" />
              </button>
            </div>
          </div>

          {filteredPasswords.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-20 text-center">
              <div className="p-6 bg-gray-100 rounded-full mb-4">
                <Search className="w-12 h-12 text-gray-400" />
              </div>
              <h3 className="text-xl font-semibold text-gray-700">No passwords found</h3>
              <p className="text-gray-500 max-w-xs mt-2">
                {search ? `No results for "${search}"` : "Start by adding your first password to the vault."}
              </p>
              {!search && (
                <button 
                  onClick={() => setIsFormOpen(true)}
                  className="google-button mt-6"
                >
                  Add Password
                </button>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              <AnimatePresence mode="popLayout">
                {filteredPasswords.map(entry => (
                  <PasswordCard 
                    key={entry.id} 
                    entry={entry} 
                    masterKey={masterKey}
                    onEdit={() => { setEditingEntry(entry); setIsFormOpen(true); }}
                    onDelete={() => handleDelete(entry.id)}
                  />
                ))}
              </AnimatePresence>
            </div>
          )}
        </main>
      </div>

      {/* Floating Action Button (Mobile) */}
      <div className="md:hidden fixed bottom-6 right-6 z-20">
        {/* Already handled in main content header for better visibility, but can be here too */}
      </div>

      {/* Modals */}
      <AnimatePresence>
        {isFormOpen && (
          <PasswordForm 
            entry={editingEntry} 
            masterKey={masterKey} 
            onClose={() => { setIsFormOpen(false); setEditingEntry(null); }} 
          />
        )}
      </AnimatePresence>
      
      {/* Footer */}
      <footer className="bg-white border-t border-gray-200 py-4 px-8 text-center text-sm text-gray-500">
        <div className="flex items-center justify-center gap-2">
          <Shield className="w-4 h-4 text-blue-600" />
          <span>G-Pass Manager &copy; 2026. Secure & Private.</span>
        </div>
      </footer>
    </div>
  );
}

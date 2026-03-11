import { NextPage } from 'next';
import { useState } from 'react';
import { useRouter } from 'next/router';
import { useAuth } from '@shared/hooks/useAuth';
import { userSearchApi } from '@shared/lib/api-client';
import Layout from '../components/layout/Layout';
import { FiSearch, FiX } from 'react-icons/fi';

interface SearchUser {
    id: string;
    name?: string;
    username?: string;
    avatar?: string;
    headline?: string;
}

const SearchPage: NextPage = () => {
    const { user, isLoading: authLoading } = useAuth();
    const router = useRouter();
    const [query, setQuery] = useState('');
    const [results, setResults] = useState<SearchUser[]>([]);
    const [loading, setLoading] = useState(false);
    const [searched, setSearched] = useState(false);

    if (authLoading) {
        return (
            <div className="min-h-screen bg-surface-50 flex items-center justify-center">
                <div className="w-8 h-8 border-2 border-stone-300 border-t-brand-500 rounded-full animate-spin" />
            </div>
        );
    }

    if (!user) {
        router.push('/auth/login');
        return null;
    }

    const handleSearch = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!query.trim()) return;
        setLoading(true);
        setSearched(true);
        try {
            const res = await userSearchApi.searchUsers(query.trim());
            setResults(res.data.users);
        } catch (error) {
            console.error('Search failed', error);
        } finally {
            setLoading(false);
        }
    };

    const handleInputChange = async (value: string) => {
        setQuery(value);
        if (!value.trim()) {
            setResults([]);
            setSearched(false);
            return;
        }
        // Live search after 2 characters
        if (value.trim().length >= 2) {
            try {
                const res = await userSearchApi.searchUsers(value.trim());
                setResults(res.data.users);
                setSearched(true);
            } catch (error) {
                console.error('Search failed', error);
            }
        }
    };

    return (
        <Layout>
            <div className="max-w-2xl mx-auto px-4 py-4">
                {/* Search Bar */}
                <form onSubmit={handleSearch} className="relative mb-6">
                    <FiSearch className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-stone-400" />
                    <input
                        type="text"
                        value={query}
                        onChange={e => handleInputChange(e.target.value)}
                        placeholder="Search people..."
                        autoFocus
                        className="w-full rounded-xl border border-stone-300 bg-stone-100 py-3 pl-12 pr-10 text-sm text-stone-800 placeholder:text-stone-400 focus:bg-white focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20 transition"
                    />
                    {query && (
                        <button type="button" onClick={() => { setQuery(''); setResults([]); setSearched(false); }} className="absolute right-4 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-600">
                            <FiX className="w-5 h-5" />
                        </button>
                    )}
                </form>

                {/* Loading */}
                {loading && (
                    <div className="flex justify-center py-8">
                        <div className="w-6 h-6 border-2 border-stone-300 border-t-brand-500 rounded-full animate-spin" />
                    </div>
                )}

                {/* Results */}
                {!loading && results.length > 0 && (
                    <div className="space-y-1">
                        {results.map(u => {
                            const initial = u.name?.[0]?.toUpperCase() || u.username?.[0]?.toUpperCase() || 'U';
                            return (
                                <button
                                    key={u.id}
                                    onClick={() => router.push(`/profile/${u.id}`)}
                                    className="flex items-center gap-3 w-full px-4 py-3 rounded-xl hover:bg-stone-100 transition text-left"
                                >
                                    <div className="w-12 h-12 rounded-full overflow-hidden flex-shrink-0">
                                        {u.avatar ? (
                                            <img src={u.avatar} alt="" className="w-full h-full object-cover" />
                                        ) : (
                                            <div className="w-full h-full bg-brand-50 flex items-center justify-center text-sm font-bold text-brand-600">{initial}</div>
                                        )}
                                    </div>
                                    <div className="flex-1 min-w-0">
                                        <p className="text-sm font-semibold text-stone-800 leading-snug">{u.name || u.username || 'User'}</p>
                                    <p className="text-xs text-stone-500 mt-0.5">{u.headline || (u.username ? `@${u.username}` : (u.profileType ? u.profileType.charAt(0).toUpperCase() + u.profileType.slice(1) : 'Member'))}</p>
                                        {u.name && <p className="text-xs text-stone-400 truncate">{u.username}</p>}
                                    </div>
                                </button>
                            );
                        })}
                    </div>
                )}

                {/* Empty state */}
                {!loading && searched && results.length === 0 && (
                    <div className="text-center py-12">
                        <FiSearch className="w-12 h-12 mx-auto text-stone-300 mb-3" />
                        <p className="text-sm text-stone-500">No users found for &quot;{query}&quot;</p>
                    </div>
                )}

                {/* Initial state */}
                {!searched && !loading && (
                    <div className="text-center py-16">
                        <FiSearch className="w-16 h-16 mx-auto text-stone-200 mb-4" />
                        <h3 className="text-lg font-medium text-stone-600 mb-1">Search People</h3>
                        <p className="text-sm text-stone-400">Find users by name, email, or headline</p>
                    </div>
                )}
            </div>
        </Layout>
    );
};

export default SearchPage;

import React, { useState, useEffect } from 'react';
import { View, Text, TextInput, TouchableOpacity, FlatList, ActivityIndicator } from 'react-native';
import { feedApi } from '@shared/lib/api-client';
import { Comment, User } from '@shared/types/feed';
import { formatDistanceToNow } from 'date-fns';

interface CommentSectionProps {
    postId: string;
    currentUser: User;
    onComment: (postId: string, content: string) => Promise<any>;
}

const CommentSection: React.FC<CommentSectionProps> = ({ postId, currentUser, onComment }) => {
    const [comments, setComments] = useState<Comment[]>([]);
    const [newComment, setNewComment] = useState('');
    const [loading, setLoading] = useState(false);
    const [submitting, setSubmitting] = useState(false);

    useEffect(() => {
        const fetchComments = async () => {
            setLoading(true);
            try {
                const res = await feedApi.getComments(postId, 1, 20);
                setComments(res.data.comments);
            } catch (error) {
                console.error('Failed to fetch comments', error);
            } finally {
                setLoading(false);
            }
        };
        fetchComments();
    }, [postId]);

    const handleSubmit = async () => {
        if (!newComment.trim()) return;
        setSubmitting(true);
        try {
            const comment = await onComment(postId, newComment);
            if (comment) {
                setComments(prev => [comment, ...prev]);
                setNewComment('');
            }
        } finally {
            setSubmitting(false);
        }
    };

    if (loading) {
        return <ActivityIndicator size="small" className="py-4" />;
    }

    return (
        <View className="border-t border-gray-100 p-3 bg-gray-50">
            {/* Input */}
            <View className="flex-row mb-3">
                <TextInput
                    value={newComment}
                    onChangeText={setNewComment}
                    placeholder="Write a comment..."
                    className="flex-1 border border-gray-300 rounded-l-lg px-3 py-2 bg-white"
                    editable={!submitting}
                />
                <TouchableOpacity
                    onPress={handleSubmit}
                    disabled={submitting || !newComment.trim()}
                    className="bg-blue-600 px-4 py-2 rounded-r-lg justify-center"
                >
                    <Text className="text-white font-semibold">Post</Text>
                </TouchableOpacity>
            </View>

            {/* Comments list */}
            <FlatList
                data={comments}
                keyExtractor={(item) => item.id}
                renderItem={({ item }) => (
                    <View className="flex-row mb-3">
                        <View className="w-8 h-8 rounded-full bg-gray-300 overflow-hidden mr-2">
                            {item.author.avatar ? (
                                <Image source={{ uri: item.author.avatar }} className="w-full h-full" />
                            ) : (
                                <View className="w-full h-full bg-blue-500 items-center justify-center">
                                    <Text className="text-white text-xs font-bold">
                                        {item.author.name ? item.author.name[0].toUpperCase() : 'U'}
                                    </Text>
                                </View>
                            )}
                        </View>
                        <View className="flex-1">
                            <Text className="text-sm">
                                <Text className="font-semibold">{item.author.name || item.author.email}</Text>{' '}
                                <Text className="text-gray-700">{item.content}</Text>
                            </Text>
                            <Text className="text-xs text-gray-500 mt-1">
                                {formatDistanceToNow(new Date(item.createdAt), { addSuffix: true })}
                            </Text>
                        </View>
                    </View>
                )}
                ListEmptyComponent={<Text className="text-center text-gray-500 py-4">No comments yet.</Text>}
            />
        </View>
    );
};

export default CommentSection;
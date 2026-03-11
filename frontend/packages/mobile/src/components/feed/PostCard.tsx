import React, { useState } from 'react';
import { View, Text, Image, TouchableOpacity, ActivityIndicator } from 'react-native';
import { Post, User } from '@shared/types/feed';
import { formatDistanceToNow } from 'date-fns';
import CommentSection from './CommentSection';

interface PostCardProps {
    post: Post;
    currentUser: User;
    onLike: () => void;
    onComment: (postId: string, content: string) => Promise<any>;
}

const PostCard: React.FC<PostCardProps> = ({ post, currentUser, onLike, onComment }) => {
    const [showComments, setShowComments] = useState(false);
    const [likeLoading, setLikeLoading] = useState(false);

    const handleLike = async () => {
        setLikeLoading(true);
        await onLike();
        setLikeLoading(false);
    };

    return (
        <View className="bg-white mb-4 rounded-lg shadow-sm">
            {/* Header */}
            <View className="flex-row items-center p-3">
                <View className="w-10 h-10 rounded-full bg-gray-300 overflow-hidden mr-3">
                    {post.author.avatar ? (
                        <Image source={{ uri: post.author.avatar }} className="w-full h-full" />
                    ) : (
                        <View className="w-full h-full bg-blue-500 items-center justify-center">
                            <Text className="text-white font-bold">
                                {post.author.name ? post.author.name[0].toUpperCase() : 'U'}
                            </Text>
                        </View>
                    )}
                </View>
                <View>
                    <Text className="font-semibold">{post.author.name || post.author.email}</Text>
                    <Text className="text-xs text-gray-500">
                        {formatDistanceToNow(new Date(post.createdAt), { addSuffix: true })}
                    </Text>
                </View>
            </View>

            {/* Content */}
            <View className="px-3 pb-2">
                <Text className="text-base">{post.content}</Text>
            </View>

            {/* Media (grid) */}
            {post.mediaUrls && post.mediaUrls.length > 0 && (
                <View className="flex-row flex-wrap">
                    {post.mediaUrls.map((url, idx) => (
                        <View key={idx} className="w-1/2 aspect-square p-0.5">
                            <Image source={{ uri: url }} className="w-full h-full" resizeMode="cover" />
                        </View>
                    ))}
                </View>
            )}

            {/* Actions */}
            <View className="flex-row px-3 py-2 border-t border-gray-100">
                <TouchableOpacity onPress={handleLike} disabled={likeLoading} className="flex-row items-center mr-6">
                    {likeLoading ? (
                        <ActivityIndicator size="small" color="#ef4444" />
                    ) : (
                        <>
                            <Text className={`text-lg mr-1 ${post.likedByUser ? 'text-red-600' : 'text-gray-600'}`}>❤️</Text>
                            <Text className={post.likedByUser ? 'text-red-600' : 'text-gray-600'}>{post.likeCount}</Text>
                        </>
                    )}
                </TouchableOpacity>

                <TouchableOpacity onPress={() => setShowComments(!showComments)} className="flex-row items-center">
                    <Text className="text-lg mr-1 text-gray-600">💬</Text>
                    <Text className="text-gray-600">{post.commentCount}</Text>
                </TouchableOpacity>
            </View>

            {/* Comments section */}
            {showComments && (
                <CommentSection postId={post.id} currentUser={currentUser} onComment={onComment} />
            )}
        </View>
    );
};

export default PostCard;
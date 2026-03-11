import React, { useState } from 'react';
import { View, FlatList, Text, TouchableOpacity, ActivityIndicator, RefreshControl } from 'react-native';
import { useAuth } from '@shared/hooks/useAuth';
import { useFeed } from '@shared/hooks/useFeed';
import PostCard from '../components/feed/PostCard';
import CreatePostModal from '../components/feed/CreatePostModal';
import { SafeAreaView } from 'react-native-safe-area-context';

const HomeScreen = () => {
    const { user } = useAuth();
    const { posts, loading, refreshing, hasMore, loadMore, refresh, likePost, unlikePost, addComment } = useFeed();
    const [modalVisible, setModalVisible] = useState(false);

    if (!user) return null;

    const renderFooter = () => {
        if (!hasMore) return null;
        return (
            <View className="py-4">
                <ActivityIndicator size="small" color="#3b82f6" />
            </View>
        );
    };

    return (
        <SafeAreaView className="flex-1 bg-white">
            <View className="flex-row justify-between items-center px-4 py-3 border-b border-gray-200">
                <Text className="text-2xl font-bold">Feed</Text>
                <TouchableOpacity
                    onPress={() => setModalVisible(true)}
                    className="bg-blue-600 px-4 py-2 rounded-lg"
                >
                    <Text className="text-white font-semibold">Create</Text>
                </TouchableOpacity>
            </View>

            <FlatList
                data={posts}
                keyExtractor={(item) => item.id}
                renderItem={({ item }) => (
                    <PostCard
                        post={item}
                        currentUser={user}
                        onLike={() => (item.likedByUser ? unlikePost(item.id) : likePost(item.id))}
                        onComment={addComment}
                    />
                )}
                onEndReached={loadMore}
                onEndReachedThreshold={0.5}
                ListFooterComponent={renderFooter}
                refreshControl={
                    <RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor="#3b82f6" />
                }
                contentContainerStyle={{ paddingBottom: 20 }}
            />

            <CreatePostModal visible={modalVisible} onClose={() => setModalVisible(false)} />
        </SafeAreaView>
    );
};

export default HomeScreen;
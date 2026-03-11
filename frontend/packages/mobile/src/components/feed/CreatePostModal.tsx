import React, { useState } from 'react';
import { Modal, View, Text, TextInput, TouchableOpacity, Alert } from 'react-native';
import { feedApi } from '@shared/lib/api-client';

interface CreatePostModalProps {
    visible: boolean;
    onClose: () => void;
}

const CreatePostModal: React.FC<CreatePostModalProps> = ({ visible, onClose }) => {
    const [content, setContent] = useState('');
    const [submitting, setSubmitting] = useState(false);

    const handleSubmit = async () => {
        if (!content.trim()) return;
        setSubmitting(true);
        try {
            await feedApi.createPost({ content, mediaUrls: [] }); // media upload not implemented here
            Alert.alert('Success', 'Post created');
            setContent('');
            onClose();
        } catch (error) {
            Alert.alert('Error', 'Failed to create post');
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <Modal visible={visible} animationType="slide" transparent>
            <View className="flex-1 justify-end bg-black/50">
                <View className="bg-white rounded-t-2xl p-5">
                    <Text className="text-xl font-bold mb-4">Create Post</Text>
                    <TextInput
                        value={content}
                        onChangeText={setContent}
                        placeholder="What's on your mind?"
                        multiline
                        numberOfLines={4}
                        className="border border-gray-300 rounded-lg p-3 mb-4 text-base"
                        textAlignVertical="top"
                    />
                    <View className="flex-row justify-end space-x-3">
                        <TouchableOpacity onPress={onClose} className="px-4 py-2 border rounded-lg mr-2">
                            <Text>Cancel</Text>
                        </TouchableOpacity>
                        <TouchableOpacity
                            onPress={handleSubmit}
                            disabled={submitting || !content.trim()}
                            className="bg-blue-600 px-4 py-2 rounded-lg"
                        >
                            <Text className="text-white font-semibold">{submitting ? 'Posting...' : 'Post'}</Text>
                        </TouchableOpacity>
                    </View>
                </View>
            </View>
        </Modal>
    );
};

export default CreatePostModal;
import { apiClient } from '@shared/lib/api-client';

export enum RelationshipType {
    FOLLOW = 'follow',
    CONNECT = 'connect',
    SUBSCRIBE = 'subscribe'
}

export enum RelationshipStatus {
    PENDING = 'pending',
    ACCEPTED = 'accepted',
    REJECTED = 'rejected',
    BLOCKED = 'blocked'
}

export interface Relationship {
    id: string;
    followerId: string;
    followingId: string;
    type: RelationshipType;
    status: RelationshipStatus;
    message?: string;
    createdAt: string;
    updatedAt: string;
    isInitiator: boolean;
}

export interface RelationshipStatusResponse {
    type: RelationshipType;
    status: RelationshipStatus | null;
    relationshipId: string | null;
    isInitiator: boolean;
}

export interface CreateRelationshipData {
    followingId: string;
    type: RelationshipType;
    message?: string;
}

export interface RelationshipsResponse {
    relationships: Relationship[];
    total: number;
}

export interface UsersResponse {
    followers: any[];
    total: number;
}

export interface FollowingResponse {
    following: any[];
    total: number;
}

export const relationshipsApi = {
    // Create a relationship
    createRelationship: async (data: CreateRelationshipData): Promise<Relationship> => {
        const response = await apiClient.post('/relationships', data);
        return response.data;
    },

    // Update a relationship (accept/reject)
    updateRelationship: async (id: string, data: { status?: RelationshipStatus; message?: string }): Promise<Relationship> => {
        const response = await apiClient.put(`/relationships/${id}`, data);
        return response.data;
    },

    // Remove a relationship
    removeRelationship: async (id: string): Promise<void> => {
        await apiClient.delete(`/relationships/${id}`);
    },

    // Get all relationships for current user
    getRelationships: async (params?: {
        type?: RelationshipType;
        status?: RelationshipStatus;
        page?: number;
        limit?: number;
    }): Promise<RelationshipsResponse> => {
        const response = await apiClient.get('/relationships', { params });
        return response.data;
    },

    // Get followers
    getFollowers: async (page: number = 1, limit: number = 20): Promise<UsersResponse> => {
        const response = await apiClient.get('/relationships/followers', {
            params: { page, limit }
        });
        return response.data;
    },

    // Get following
    getFollowing: async (page: number = 1, limit: number = 20): Promise<FollowingResponse> => {
        const response = await apiClient.get('/relationships/following', {
            params: { page, limit }
        });
        return response.data;
    },

    // Get pending connect requests
    getPendingRequests: async (page: number = 1, limit: number = 20): Promise<UsersResponse> => {
        const response = await apiClient.get('/relationships/pending-requests', {
            params: { page, limit }
        });
        return response.data;
    },

    // Get relationship status with a specific user
    getRelationshipStatus: async (userId: string, type?: RelationshipType): Promise<{ statuses: RelationshipStatusResponse[] }> => {
        const response = await apiClient.get(`/relationships/status/${userId}`, {
            params: { type }
        });
        return response.data;
    },

    // Quick follow user
    followUser: async (userId: string): Promise<Relationship> => {
        const response = await apiClient.post(`/relationships/${userId}/follow`);
        return response.data;
    },

    // Quick connect user
    connectUser: async (userId: string, message?: string): Promise<Relationship> => {
        const response = await apiClient.post(`/relationships/${userId}/connect`, { message });
        return response.data;
    },

    // Quick subscribe user
    subscribeUser: async (userId: string): Promise<Relationship> => {
        const response = await apiClient.post(`/relationships/${userId}/subscribe`);
        return response.data;
    },
};

export default relationshipsApi;

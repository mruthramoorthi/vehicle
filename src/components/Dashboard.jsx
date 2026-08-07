import React, { useEffect, useState } from 'react';
import { authService, getToken, removeToken } from '../services/api';

const Dashboard = ({ user, onLogout }) => {
    const [profile, setProfile] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchProfile = async () => {
            try {
                const token = getToken();
                if (token) {
                    const response = await authService.getProfile(token);
                    if (response.success) {
                        setProfile(response.user);
                    }
                }
            } catch (error) {
                console.error('Failed to fetch profile:', error);
            } finally {
                setLoading(false);
            }
        };
        fetchProfile();
    }, []);

    const handleLogout = () => {
        removeToken();
        onLogout();
    };

    return (
        <div className="dashboard-container">
            <div className="dashboard-card">
                <h1>Welcome to Vaganam!</h1>
                <div className="user-info">
                    <h2>User Profile</h2>
                    {loading ? (
                        <p>Loading profile...</p>
                    ) : profile ? (
                        <div className="profile-details">
                            <p><strong>Username:</strong> {profile.username}</p>
                            <p><strong>Email:</strong> {profile.email}</p>
                            <p><strong>Member since:</strong> {new Date(profile.created_at).toLocaleDateString()}</p>
                        </div>
                    ) : (
                        <p>Welcome {user?.username || 'User'}!</p>
                    )}
                </div>
                <button className="logout-btn" onClick={handleLogout}>
                    Logout
                </button>
            </div>
        </div>
    );
};

export default Dashboard;
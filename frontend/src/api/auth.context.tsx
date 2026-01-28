import React, { createContext, useContext, useState } from 'react';


interface AuthContextType {
    user: any;
    token: string | null;
    login: (token: string, user: any) => void;
    logout: () => void;
    isAuthenticated: boolean;
}

const AuthContext = createContext<AuthContextType | null>(null);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
    const [user, setUser] = useState<any>(() => {
        try {
            const savedUser = localStorage.getItem('user');
            if (!savedUser) return null;
            const parsed = JSON.parse(savedUser);
            // Basic validation
            if (!parsed || !parsed.id || !parsed.email) {
                localStorage.removeItem('user');
                return null;
            }
            return parsed;
        } catch {
            localStorage.removeItem('user');
            return null;
        }
    });
    const [token, setToken] = useState<string | null>(() => {
        const t = localStorage.getItem('token');
        // Basic JWT format check (3 parts separated by dots)
        if (t && t.split('.').length !== 3) {
            localStorage.removeItem('token');
            return null;
        }
        return t;
    });

    const login = (newToken: string, newUser: any) => {
        if (!newToken || !newUser?.id) return;
        localStorage.setItem('token', newToken);
        localStorage.setItem('user', JSON.stringify(newUser));
        setToken(newToken);
        setUser(newUser);
    };

    const logout = () => {
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        setToken(null);
        setUser(null);
    };

    return (
        <AuthContext.Provider value={{ user, token, login, logout, isAuthenticated: !!token }}>
            {children}
        </AuthContext.Provider>
    );
};

export const useAuth = () => {
    const context = useContext(AuthContext);
    if (!context) throw new Error("useAuth must be used within AuthProvider");
    return context;
};

import React from 'react';
import { Layout, Menu, Avatar, Dropdown, Tag } from 'antd';
import { Link, useLocation } from 'react-router-dom';
import { LogoutOutlined, DownOutlined, UserAddOutlined, TeamOutlined, HomeOutlined } from '@ant-design/icons';
import logo from '../assets/nuevoLogo.jpg';
import Cookies from 'js-cookie';
import { jwtDecode } from 'jwt-decode';

const { Header } = Layout;

const PRIMARY_COLOR = '#009885';

const AppHeader = () => {
    const location = useLocation();
    const token = Cookies.get('token');

    let userName = 'Usuario';
    let userInitial = 'U';
    let userRole = null;

    if (token) {
        try {
            const decodedToken = jwtDecode(token);
            userName = decodedToken.username || 'Usuario';
            userInitial = userName.charAt(0).toUpperCase();
            userRole = decodedToken.rol;
        } catch (error) {
            console.error('Error token:', error);
        }
    }

    const handleLogout = () => {
        Cookies.remove('token');
        localStorage.removeItem('user');
        window.location.href = "/login";
    };

    const userMenu = (
        <Menu>
            <Menu.Item key="logout" icon={<LogoutOutlined />} onClick={handleLogout} danger>
                Cerrar Sesión
            </Menu.Item>
        </Menu>
    );

    return (
        <Header style={{ 
            background: '#ffffff', 
            padding: '0 20px', 
            display: 'flex', 
            alignItems: 'center', 
            justifyContent: 'space-between', // ESTO SEPARA LOS 3 ELEMENTOS
            boxShadow: '0 2px 8px rgba(0,0,0,0.08)',
            position: 'sticky',
            top: 0,
            zIndex: 1000,
            height: '64px',
            lineHeight: '64px',
            width: '100%'
        }}>
            {/* 1. LOGO (Izquierda - Ancho fijo para no moverse) */}
            <div style={{ display: 'flex', alignItems: 'center', width: '200px' }}>
                <img src={logo} alt="Logo" style={{ height: '45px', objectFit: 'contain' }} />
            </div>

            {/* 2. MENÚ CENTRAL (Flexible) */}
            <div style={{ flex: 1, display: 'flex', justifyContent: 'center' }}>
                <Menu 
                    mode="horizontal" 
                    selectedKeys={[location.pathname]} 
                    style={{ 
                        borderBottom: 'none', 
                        width: '100%', 
                        maxWidth: '600px',
                        justifyContent: 'center',
                        background: 'transparent',
                        fontSize: '15px',
                        lineHeight: '62px'
                    }}
                >
                    <Menu.Item key="/home" icon={<HomeOutlined />}>
                        <Link to="/home">Inicio</Link>
                    </Menu.Item>

                    {userRole === 'Superusuario' && (
                        <>
                            <Menu.Item key="/usuarios" icon={<TeamOutlined />}>
                                <Link to="/usuarios">Usuarios</Link>
                            </Menu.Item>
                            <Menu.Item key="/register" icon={<UserAddOutlined />}>
                                <Link to="/register">Registrar</Link>
                            </Menu.Item>
                        </>
                    )}
                </Menu>
            </div>

            {/* 3. PERFIL USUARIO (Derecha - Ancho fijo) */}
            <div style={{ width: '200px', display: 'flex', justifyContent: 'flex-end', alignItems: 'center' }}>
                <Dropdown overlay={userMenu} trigger={['click']}>
                    <div style={{ 
                        cursor: 'pointer', 
                        display: 'flex', 
                        alignItems: 'center', 
                        padding: '4px 12px', 
                        borderRadius: '30px', 
                        border: '1px solid #f0f0f0',
                        transition: 'all 0.3s',
                        background: '#fafafa',
                        height: '40px',
                        lineHeight: '1.2'
                    }}
                    >
                        <Avatar 
                            style={{ backgroundColor: PRIMARY_COLOR, color: '#fff', fontSize: '14px', marginRight: 8 }} 
                            size="small"
                        >
                            {userInitial}
                        </Avatar>
                        
                        <div style={{ display: 'flex', flexDirection: 'column', marginRight: 8 }}>
                            <span style={{ fontWeight: 600, color: '#333', fontSize: '12px' }}>{userName}</span>
                            <span style={{ fontSize: '10px', color: '#888' }}>{userRole}</span>
                        </div>
                        
                        <DownOutlined style={{ fontSize: '10px', color: '#999' }} />
                    </div>
                </Dropdown>
            </div>
        </Header>
    );
};

export default AppHeader;
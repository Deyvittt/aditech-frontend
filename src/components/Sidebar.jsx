import React, { useState, useEffect } from 'react';
import { Layout, Menu } from 'antd';
import {
    FileTextOutlined,
    FolderOpenOutlined,
    PlusOutlined,
    UnorderedListOutlined,
    MenuUnfoldOutlined,
    MenuFoldOutlined,
    LinkOutlined,
    SettingOutlined,
    FileProtectOutlined, 
    ProfileOutlined, 
    DashboardOutlined
} from '@ant-design/icons';
import { Link, useLocation } from 'react-router-dom';

const { Sider } = Layout;
const { SubMenu } = Menu;

const Sidebar = ({ onCollapse }) => {
    const [collapsed, setCollapsed] = useState(false);
    const location = useLocation();
    const [userRole, setUserRole] = useState(null);

    useEffect(() => {
        const userData = localStorage.getItem('user');
        if (userData) {
            try {
                const user = JSON.parse(userData);
                setUserRole(user.rol);
            } catch (e) {
                console.error("Error parsing user data:", e);
            }
        }
    }, [location]);

    const toggleCollapsed = () => {
        setCollapsed(!collapsed);
        if (onCollapse) onCollapse(!collapsed);
    };

    return (
        <Sider
            collapsible
            collapsed={collapsed}
            onCollapse={toggleCollapsed}
            width={240}
            style={{
                background: '#001529',
                boxShadow: '2px 0 8px rgba(0,0,0,0.15)',
                zIndex: 10,
                height: '100vh',         
                position: 'sticky',      
                top: 0,                  
                left: 0,                 
                overflow: 'auto'         
            }}
            trigger={null}
        >
            <div 
                onClick={toggleCollapsed}
                style={{
                    height: '64px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    background: '#002140',
                    cursor: 'pointer',
                    color: '#fff',
                    fontSize: '18px',
                    transition: 'all 0.3s',
                    position: 'sticky', 
                    top: 0,
                    zIndex: 11,
                    width: '100%'
                }}
            >
                {collapsed ? <MenuUnfoldOutlined /> : <MenuFoldOutlined />}
            </div>

            <Menu
                theme="dark"
                mode="inline"
                // Esto selecciona la opción basada en la URL actual
                defaultSelectedKeys={[location.pathname]}
                selectedKeys={[location.pathname]}
                style={{ background: '#001529', borderRight: 0 }}
            >
                <Menu.Item key="/home" icon={<DashboardOutlined />}>
                    <Link to="/home">Dashboard</Link>
                </Menu.Item>

                <SubMenu key="enlaces" icon={<LinkOutlined />} title="Enlaces">
                    <Menu.Item key="/enlaces" icon={<UnorderedListOutlined />}>
                        <Link to="/enlaces">Listar Enlaces</Link>
                    </Menu.Item>
                    {(userRole === 'Superusuario' || userRole === 'Normal') && (
                        <Menu.Item key="/addEnlace" icon={<PlusOutlined />}>
                            <Link to="/addEnlace">Agregar Enlace</Link>
                        </Menu.Item>
                    )}
                </SubMenu>

                <SubMenu key="contratos" icon={<FileTextOutlined />} title="Contratos">
                    <Menu.Item key="/contratos" icon={<UnorderedListOutlined />}>
                        <Link to="/contratos">Listar Contratos</Link>
                    </Menu.Item>
                    {(userRole === 'Superusuario' || userRole === 'Normal') && (
                        <Menu.Item key="/addContrato" icon={<PlusOutlined />}>
                            <Link to="/addContrato">Agregar Contrato</Link>
                        </Menu.Item>
                    )}
                </SubMenu>

                <SubMenu key="servicios" icon={<FolderOpenOutlined />} title="Servicios">
                    <Menu.Item key="/servicios" icon={<UnorderedListOutlined />}>
                        <Link to="/servicios">Listar Servicios</Link>
                    </Menu.Item>
                    {(userRole === 'Superusuario' || userRole === 'Normal') && (
                        <Menu.Item key="/addServicioP1" icon={<PlusOutlined />}>
                            <Link to="/addServicioP1">Nuevo Servicio</Link>
                        </Menu.Item>
                    )}
                </SubMenu>

                <SubMenu key="avanzados" icon={<SettingOutlined />} title="Gestión Global">
                    {/* --- CORRECCIÓN AQUÍ: Claves idénticas a las rutas --- */}
                    
                    {/* Si tu ruta es /allenlaces (todo minúscula) */}
                    <Menu.Item key="/allenlaces" icon={<FileTextOutlined />}>
                        <Link to="/allenlaces">Todo: Enlaces</Link>
                    </Menu.Item>
                    
                    {/* Si tu ruta es /allContratos (camelCase) */}
                    <Menu.Item key="/allContratos" icon={<FileProtectOutlined />}>
                        <Link to="/allContratos">Todo: Contratos</Link>
                    </Menu.Item>
                    
                    {/* Si tu ruta es /allServicios (camelCase) */}
                    <Menu.Item key="/allServicios" icon={<ProfileOutlined />}>
                        <Link to="/allServicios">Todo: Servicios</Link>
                    </Menu.Item>
                </SubMenu>
            </Menu>
        </Sider>
    );
};

export default Sidebar;
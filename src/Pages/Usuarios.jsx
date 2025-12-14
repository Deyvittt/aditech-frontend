import React, { useState, useEffect } from 'react';
import { Card, Row, Col, Button, Space, Divider, Typography, Input, message, Modal, Tag } from 'antd';
import { DeleteOutlined, EditOutlined, ArrowLeftOutlined, SearchOutlined, UserOutlined } from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import Cookies from "js-cookie";
import { jwtDecode } from "jwt-decode";
import LoadingSpinner from "../components/LoadingSpinner"; // Asegúrate de tener este componente
import EditUserDrawer from '../components/EditUserDrawer';

const { Title } = Typography;
const { confirm } = Modal;

const Usuarios = () => {
    const navigate = useNavigate();
    const [searchTerm, setSearchTerm] = useState('');
    const [loading, setLoading] = useState(true);
    
    // Estado para los usuarios REALES de la BD
    const [usuariosData, setUsuariosData] = useState([]);
    const [filteredUsers, setFilteredUsers] = useState([]);

    const [drawerVisible, setDrawerVisible] = useState(false);
    const [selectedUser, setSelectedUser] = useState(null);

    // Seguridad RBAC
    const token = Cookies.get('token');
    const [userRole, setUserRole] = useState('');

    useEffect(() => {
        if (token) {
            const decoded = jwtDecode(token);
            setUserRole(decoded.rol); // Obtenemos el rol del usuario logueado
        }
        fetchUsuarios();
    }, [token]);

    // --- 1. Obtener Usuarios de la BD ---
    const fetchUsuarios = async () => {
        try {
            setLoading(true);
            // Ajusta la ruta si tu backend usa '/users' o '/usuarios'
            const response = await axios.get(`${process.env.REACT_APP_BACKEND_URI}usuarios`, {
                headers: { Authorization: `Bearer ${token}` }
            });
            
            // Asumiendo que el backend devuelve un array directo o { usuarios: [...] }
            const data = response.data.usuarios || response.data || [];
            setUsuariosData(data);
            setFilteredUsers(data);
        } catch (error) {
            console.error("Error al cargar usuarios:", error);
            message.error("Error al cargar la lista de usuarios");
        } finally {
            setLoading(false);
        }
    };

    // --- 2. Filtrado en tiempo real ---
    const handleSearch = (e) => {
        const value = e.target.value.toLowerCase();
        setSearchTerm(value);
        
        const filtered = usuariosData.filter(usuario => {
            const fullName = `${usuario.nombre} ${usuario.apellidoP} ${usuario.apellidoM || ''}`.toLowerCase();
            return fullName.includes(value) || usuario.nombreUsuario.toLowerCase().includes(value);
        });
        setFilteredUsers(filtered);
    };

    const handleEditClick = (usuario) => {
        setSelectedUser(usuario);
        setDrawerVisible(true);
    };

    const handleSaveUser = async (updatedUser) => {
        try{
            await axios.patch(
                `${process.env.REACT_APP_BACKEND_URI}usuarios/${updatedUser.id}`,
                updatedUser,
                { headers: { Authorization: `Bearer ${token}` } }
            );

            message.success('Usuario actualizado correctamente');
            setDrawerVisible(false);
            fetchUsuarios();

        }catch(error){
            console.error("Error al actualizar:", error);
            message.error("No se pudo actualizar el usuario");
        }
    };

    const handleDeleteClick = (id) => {
        confirm({
            title: '¿Eliminar usuario?',
            content: 'Esta acción deshabilitará el acceso al sistema.',
            okText: 'Sí, eliminar',
            okType: 'danger',
            cancelText: 'Cancelar',
            onOk: async () => {
                try{
                    await axios.delete(
                        `${process.env.REACT_APP_BACKEND_URI}usuarios/${id}`,
                        { headers: { Authorization: `Bearer ${token}` } }
                     );
                     message.success("Usuario eliminado");
                     fetchUsuarios();
                }catch(error){
                    console.error("Error al eliminar:", error);
                    message.error("No se pudo eliminar el usuario");
                }
            }
        });
    };

    if (loading) return <LoadingSpinner />;

    return (
        <div style={{ marginTop: '80px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '24px' }}>
                <Title level={3} style={{ margin: 0 }}>Gestión de Usuarios</Title>
                <div style={{ display: 'flex', alignItems: 'center' }}>
                    <Input
                        placeholder="Buscar por nombre o usuario..."
                        prefix={<SearchOutlined />}
                        value={searchTerm}
                        onChange={handleSearch}
                        style={{ marginRight: '16px', width: '300px' }}
                    />
                    <Button
                        type="text"
                        icon={<ArrowLeftOutlined />}
                        onClick={() => navigate('/home')}
                    >
                        Volver
                    </Button>
                </div>
            </div>
            
            <Divider style={{ margin: '0 24px 24px' }} />
            
            <div style={{ padding: '0 24px 24px' }}>
                <Row gutter={[16, 16]}>
                    {filteredUsers.length > 0 ? (
                        filteredUsers.map((usuario) => (
                            <Col xs={24} sm={12} lg={8} key={usuario.id}>
                                <UserCard 
                                    usuario={usuario} 
                                    onEditClick={handleEditClick} 
                                    onDeleteClick={handleDeleteClick}
                                    currentUserRole={userRole} 
                                />
                            </Col>
                        ))
                    ) : (
                        <div style={{ width: '100%', textAlign: 'center', marginTop: '50px', color: '#999' }}>
                            No se encontraron usuarios.
                        </div>
                    )}
                </Row>
            </div>

            {selectedUser && (
                <EditUserDrawer
                    visible={drawerVisible}
                    onClose={() => setDrawerVisible(false)}
                    usuario={selectedUser}
                    onSave={handleSaveUser}
                />
            )}
        </div>
    );
};

// --- Componente de Tarjeta Actualizado ---
const UserCard = ({ usuario, onEditClick, onDeleteClick, currentUserRole }) => {
    // Concatenar nombre completo
    const nombreCompleto = `${usuario.nombre} ${usuario.apellidoP} ${usuario.apellidoM || ''}`;

    // Color del tag según el rol
    const getRolColor = (rol) => {
        if (rol === 'Superusuario') return 'red';
        if (rol === 'Normal') return 'blue';
        return 'green'; // Lector
    };

    return (
        <Card
            hoverable
            actions={[
                // Botón Editar (Superusuario y Normal)
                (currentUserRole === 'Superusuario' || currentUserRole === 'Normal') && (
                    <Button type="text" icon={<EditOutlined />} onClick={() => onEditClick(usuario)}>
                        Editar
                    </Button>
                ),
                // Botón Eliminar (SOLO Superusuario)
                (currentUserRole === 'Superusuario') && (
                    <Button type="text" danger icon={<DeleteOutlined />} onClick={() => onDeleteClick(usuario.id)}>
                        Eliminar
                    </Button>
                )
            ].filter(Boolean)} // Filtra los 'false' si el rol no cumple
        >
            <Card.Meta
                avatar={<UserOutlined style={{ fontSize: 24, color: '#1890ff', backgroundColor: '#e6f7ff', padding: 8, borderRadius: '50%' }} />}
                title={
                    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                        <span title={nombreCompleto} style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: '140px' }}>
                            {nombreCompleto}
                        </span>
                        <Tag color={getRolColor(usuario.rol)}>{usuario.rol}</Tag>
                    </div>
                }
                description={
                    <div style={{ marginTop: 10 }}>
                        <p style={{ margin: 0 }}><strong>Usuario:</strong> {usuario.nombreUsuario}</p>
                        <p style={{ margin: 0 }}><strong>Cargo:</strong> {usuario.cargo || 'Sin asignar'}</p>
                        <p style={{ margin: 0, fontSize: '12px', color: '#888' }}>{usuario.direccion || 'Sin dirección'}</p>
                        <div style={{ marginTop: 8, fontSize: '12px' }}>
                            📧 {usuario.correo}
                        </div>
                    </div>
                }
            />
        </Card>
    );
};

export default Usuarios;
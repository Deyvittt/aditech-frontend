import React, { useState, useEffect } from 'react';
import { Input, Button, Form, Row, Col, message, Select, Card, Typography, Divider } from 'antd';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import Cookies from 'js-cookie';
import LoadingSpinner from "../components/LoadingSpinner";
import { UserOutlined, MailOutlined, PhoneOutlined, BankOutlined, EnvironmentOutlined, TeamOutlined, IdcardOutlined, ArrowLeftOutlined, UserAddOutlined } from '@ant-design/icons';

const { Title } = Typography;

const AddEnlace = () => {
    const navigate = useNavigate();
    const [form] = Form.useForm();
    
    // Estados
    const [dependenciaOptions, setDependenciaOptions] = useState([]);
    const [direccionOptions, setDireccionOptions] = useState([]);
    const [departamentoOptions, setDepartamentoOptions] = useState([]);
    const [cargoOptions, setCargoOptions] = useState([]);
    
    const [selectedDependencia, setSelectedDependencia] = useState(null);
    const [selectedDireccion, setSelectedDireccion] = useState(null);
    
    const [loading, setLoading] = useState(true);
    const token = Cookies.get('token');

    useEffect(() => {
        // Validación de Rol
        const userData = localStorage.getItem('user');
        if (userData) {
            const user = JSON.parse(userData);
            if (user.rol === 'Lector') {
                message.error('No tienes permisos para agregar enlaces.');
                navigate('/enlaces');
                return;
            }
        } else {
            navigate('/login');
            return;
        }

        fetchCatalogosIniciales();
    }, [navigate, token]);

    const fetchCatalogosIniciales = async () => {
        try {
            // Quitamos la diagonal final para asegurar compatibilidad
            const [resDeps, resCargos] = await Promise.all([
                axios.get(`${process.env.REACT_APP_BACKEND_URI}dependencias`, { headers: { Authorization: `Bearer ${token}` } }),
                axios.get(`${process.env.REACT_APP_BACKEND_URI}cargos`, { headers: { Authorization: `Bearer ${token}` } })
            ]);

            // --- CORRECCIÓN DE MAPEO ---
            const deps = resDeps.data.dependencias || resDeps.data || [];
            setDependenciaOptions(deps.map(d => ({ 
                value: d.idDependencia || d.id,       // Busca idDependencia O id
                label: d.nombreDependencia || d.nombre // Busca nombreDependencia O nombre
            })));

            const cargos = resCargos.data.cargos || resCargos.data || [];
            setCargoOptions(cargos.map(c => ({ 
                value: c.idCargo || c.id, 
                label: c.nombreCargo || c.nombre 
            })));
            
            setLoading(false);
        } catch (error) {
            console.error("Error cargando catálogos:", error);
            message.error("Error al cargar listas.");
            setLoading(false);
        }
    };

    const getDirecciones = async (dependenciaId) => {
        try {
            const res = await axios.get(`${process.env.REACT_APP_BACKEND_URI}direcciones/dependencias/${dependenciaId}`, {
                headers: { Authorization: `Bearer ${token}` }
            });
            const dirs = res.data.direcciones || [];
            
            // --- CORRECCIÓN DE MAPEO DIRECCIONES ---
            setDireccionOptions(dirs.map(d => ({ 
                value: d.idDireccion || d.id, 
                label: d.nombreDireccion || d.nombre 
            })));
            
            setSelectedDireccion(null);
            setDepartamentoOptions([]);
            form.setFieldsValue({ direccion: null, departamento: null });
        } catch (error) { console.error(error); }
    };

    const getDepartamentos = async (direccionId) => {
        try {
            const res = await axios.get(`${process.env.REACT_APP_BACKEND_URI}departamentos/direcciones/${direccionId}`, {
                headers: { Authorization: `Bearer ${token}` }
            });
            const deptos = res.data.departamentos || [];
            
            // --- CORRECCIÓN DE MAPEO DEPARTAMENTOS ---
            setDepartamentoOptions(deptos.map(d => ({ 
                value: d.idDepartamento || d.id, 
                label: d.nombreDepartamento || d.nombre 
            })));
            
            form.setFieldsValue({ departamento: null });
        } catch (error) { console.error(error); }
    };

    const handleDependenciaChange = (val) => {
        setSelectedDependencia(val);
        getDirecciones(val);
    };

    const handleDireccionChange = (val) => {
        setSelectedDireccion(val);
        getDepartamentos(val);
    };

    const handleSubmit = async (values) => {
        setLoading(true);
        const userStorage = JSON.parse(localStorage.getItem('user'));
        const userId = userStorage ? userStorage.idUsuario : null;

        const enlaceData = {
            nombre: values.nombre,
            apellidoP: values.apellidoPaterno,
            apellidoM: values.apellidoMaterno,
            correo: values.correo,
            telefono: values.telefono,
            estatus: 1,
            adscripcion_id: values.departamento || null,
            cargo_id: values.cargo,
            auth_user_id: userId, 
            tipoPersona_id: 1, 
            direccion_id: values.direccion,
            dependencia_id: values.dependencia
        };

        try {
            await axios.post(`${process.env.REACT_APP_BACKEND_URI}enlaces`, enlaceData, {
                headers: { Authorization: `Bearer ${token}` }
            });
            message.success('Enlace agregado exitosamente');
            navigate('/enlaces');
        } catch (error) {
            console.error('Error:', error);
            if (error.response && error.response.status === 435) {
                message.error('Ya hay un enlace para esta dependencia');
            } else {
                message.error('Error al agregar el enlace');
            }
        } finally {
            setLoading(false);
        }
    };

    if (loading) return <LoadingSpinner />;

    return (
        <div>
            {/* Header */}
            <div style={{ display: 'flex', alignItems: 'center', marginBottom: '20px' }}>
                <Button 
                    icon={<ArrowLeftOutlined />} 
                    onClick={() => navigate('/enlaces')} 
                    style={{ marginRight: '15px', border: 'none', background: 'transparent' }}
                />
                <Title level={2} style={{ margin: 0, color: '#009885' }}>Nuevo Enlace</Title>
            </div>

            <Card bordered={false} style={{ borderRadius: '12px', boxShadow: '0 4px 12px rgba(0,0,0,0.05)' }}>
                <Form form={form} layout="vertical" onFinish={handleSubmit}>
                    
                    {/* SECCIÓN: UBICACIÓN */}
                    <Title level={5} style={{ color: '#888', borderBottom: '1px solid #eee', paddingBottom: '10px', marginBottom: '20px' }}>
                        🏢 Ubicación y Cargo
                    </Title>
                    <Row gutter={24}>
                        <Col xs={24} md={12}>
                            <Form.Item name="dependencia" label="Dependencia" rules={[{ required: true, message: 'Requerido' }]}>
                                <Select 
                                    size="large"
                                    placeholder="Selecciona..." 
                                    onChange={handleDependenciaChange}
                                    options={dependenciaOptions}
                                    showSearch
                                    filterOption={(input, option) => (option?.label ?? '').toLowerCase().includes(input.toLowerCase())}
                                    suffixIcon={<BankOutlined />}
                                />
                            </Form.Item>
                        </Col>
                        <Col xs={24} md={12}>
                            <Form.Item name="direccion" label="Dirección" rules={[{ required: true, message: 'Requerido' }]}>
                                <Select 
                                    size="large"
                                    placeholder="Selecciona..." 
                                    onChange={handleDireccionChange}
                                    options={direccionOptions}
                                    disabled={!selectedDependencia}
                                    showSearch
                                    filterOption={(input, option) => (option?.label ?? '').toLowerCase().includes(input.toLowerCase())}
                                    suffixIcon={<EnvironmentOutlined />}
                                />
                            </Form.Item>
                        </Col>
                        <Col xs={24} md={12}>
                            <Form.Item name="departamento" label="Departamento">
                                <Select 
                                    size="large"
                                    placeholder="Selecciona..." 
                                    options={departamentoOptions}
                                    disabled={!selectedDireccion}
                                    showSearch
                                    filterOption={(input, option) => (option?.label ?? '').toLowerCase().includes(input.toLowerCase())}
                                    suffixIcon={<TeamOutlined />}
                                />
                            </Form.Item>
                        </Col>
                        <Col xs={24} md={12}>
                            <Form.Item name="cargo" label="Cargo" rules={[{ required: true, message: 'Requerido' }]}>
                                <Select 
                                    size="large"
                                    placeholder="Selecciona..." 
                                    options={cargoOptions}
                                    showSearch
                                    filterOption={(input, option) => (option?.label ?? '').toLowerCase().includes(input.toLowerCase())}
                                    suffixIcon={<IdcardOutlined />}
                                />
                            </Form.Item>
                        </Col>
                    </Row>

                    {/* SECCIÓN: DATOS PERSONALES */}
                    <Title level={5} style={{ color: '#888', borderBottom: '1px solid #eee', paddingBottom: '10px', marginBottom: '20px', marginTop: '20px' }}>
                        👤 Datos Personales
                    </Title>
                    <Row gutter={24}>
                        <Col xs={24} md={8}>
                            <Form.Item name="nombre" label="Nombre" rules={[{ required: true, message: 'Requerido' }]}>
                                <Input size="large" prefix={<UserOutlined />} placeholder="Nombre(s)" />
                            </Form.Item>
                        </Col>
                        <Col xs={24} md={8}>
                            <Form.Item name="apellidoPaterno" label="Apellido Paterno" rules={[{ required: true, message: 'Requerido' }]}>
                                <Input size="large" prefix={<UserOutlined />} placeholder="Apellido Paterno" />
                            </Form.Item>
                        </Col>
                        <Col xs={24} md={8}>
                            <Form.Item name="apellidoMaterno" label="Apellido Materno" rules={[{ required: true, message: 'Requerido' }]}>
                                <Input size="large" prefix={<UserOutlined />} placeholder="Apellido Materno" />
                            </Form.Item>
                        </Col>
                        
                        <Col xs={24} md={12}>
                            <Form.Item name="correo" label="Correo" rules={[{ required: true, type: 'email', message: 'Correo inválido' }]}>
                                <Input size="large" prefix={<MailOutlined />} placeholder="ejemplo@email.com" />
                            </Form.Item>
                        </Col>
                        <Col xs={24} md={12}>
                            <Form.Item name="telefono" label="Teléfono" rules={[{ required: true, message: 'Requerido' }]}>
                                <Input 
                                    size="large"
                                    prefix={<PhoneOutlined />} 
                                    placeholder="10 dígitos" 
                                    maxLength={10}
                                    onChange={(e) => {
                                        const val = e.target.value.replace(/\D/g, '');
                                        form.setFieldsValue({ telefono: val });
                                    }}
                                />
                            </Form.Item>
                        </Col>
                    </Row>

                    <Divider />

                    <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '15px' }}>
                        <Button size="large" onClick={() => navigate('/enlaces')}>Cancelar</Button>
                        <Button 
                            type="primary" 
                            htmlType="submit" 
                            size="large" 
                            icon={<UserAddOutlined />}
                            style={{ backgroundColor: '#009885', borderColor: '#009885' }}
                        >
                            Guardar Enlace
                        </Button>
                    </div>
                </Form>
            </Card>
        </div>
    );
};

export default AddEnlace;
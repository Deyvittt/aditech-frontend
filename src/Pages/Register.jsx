import React, { useEffect, useState } from 'react';
import { Form, Input, Button, Row, Col, Select, message, Card, Typography, Divider } from 'antd';
import { UserOutlined, LockOutlined, MailOutlined, PhoneOutlined, BankOutlined, EnvironmentOutlined, TeamOutlined, IdcardOutlined } from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import Cookies from 'js-cookie';
import LoadingSpinner from "../components/LoadingSpinner";

const { Title } = Typography;
const { Option } = Select;

const Register = () => {
    const navigate = useNavigate();
    
    // Estados
    const [dependencias, setDependencias] = useState([]);
    const [direcciones, setDirecciones] = useState([]);
    const [departamentos, setDepartamentos] = useState([]);
    const [cargos, setCargos] = useState([]);
    
    const [selectedDependencia, setSelectedDependencia] = useState(null);
    const [selectedDireccion, setSelectedDireccion] = useState(null);
    const [selectedDepartamento, setSelectedDepartamento] = useState(null);
    
    const [loading, setLoading] = useState(true);
    const token = Cookies.get('token');

    // Validaciones
    const validatePassword = (_, value) => {
        const lengthRule = value.length >= 8;
        const capitalRule = /[A-Z]/.test(value);
        const numberRule = /\d/.test(value);
        const specialCharRule = /[@$!%*?&#.]/.test(value);

        if (value.length > 0 && !lengthRule) return Promise.reject('Mínimo 8 caracteres');
        if (value.length > 0 && !capitalRule) return Promise.reject('Al menos una mayúscula');
        if (value.length > 0 && (!numberRule || !specialCharRule)) return Promise.reject('Al menos un número y un carácter especial');
        return Promise.resolve();
    };

    const validateConfirmPassword = ({ getFieldValue }) => ({
        validator(_, value) {
            if (value && getFieldValue('password') !== value) {
                return Promise.reject(new Error('¡Las contraseñas no coinciden!'));
            }
            return Promise.resolve();
        },
    });

    // Carga inicial
    useEffect(() => {
        const fetchCatalogosIniciales = async () => {
            try {
                const [resDeps, resCargos] = await Promise.all([
                    axios.get(`${process.env.REACT_APP_BACKEND_URI}dependencias`, { headers: { Authorization: `Bearer ${token}` } }),
                    axios.get(`${process.env.REACT_APP_BACKEND_URI}cargos`, { headers: { Authorization: `Bearer ${token}` } })
                ]);

                const listaDeps = resDeps.data.dependencias || resDeps.data || [];
                const depsMapped = Array.isArray(listaDeps) ? listaDeps.map(dep => ({
                    value: dep.id || dep.idDependencia,
                    label: dep.nombre || dep.nombreDependencia
                })) : [];
                setDependencias(depsMapped);

                const listaCargos = resCargos.data.cargos || resCargos.data || [];
                setCargos(Array.isArray(listaCargos) ? listaCargos : []);

            } catch (error) {
                console.error('Error cargando catálogos:', error);
                message.error("Error al cargar catálogos.");
            } finally {
                setLoading(false);
            }
        };
        fetchCatalogosIniciales();
    }, [token]);

    // Funciones de carga dinámica
    const getDirecciones = async (dependenciaId) => {
        try {
            const response = await axios.get(`${process.env.REACT_APP_BACKEND_URI}direcciones/dependencias/${dependenciaId}`, {
                headers: { Authorization: `Bearer ${token}` }
            });
            const lista = response.data.direcciones || response.data || [];
            setDirecciones(lista.map(dir => ({ value: dir.id || dir.idDireccion, label: dir.nombre })));
            setSelectedDireccion(null);
            setDepartamentos([]);
        } catch (error) { console.error(error); }
    };

    const getDepartamentos = async (direccionId) => {
        try {
            const response = await axios.get(`${process.env.REACT_APP_BACKEND_URI}departamentos/direcciones/${direccionId}`, {
                headers: { Authorization: `Bearer ${token}` }
            });
            const lista = response.data.departamentos || response.data || [];
            setDepartamentos(lista.map(dep => ({ value: dep.id || dep.idDepartamento, label: dep.nombre })));
            setSelectedDepartamento(null);
        } catch (error) { console.error(error); }
    };

    const handleDependenciaChange = async (value) => {
        setSelectedDependencia(value);
        setSelectedDireccion(null);
        setSelectedDepartamento(null);
        setDirecciones([]);
        setDepartamentos([]);
        await getDirecciones(value);
    };

    const handleDireccionChange = async (value) => {
        setSelectedDireccion(value);
        setSelectedDepartamento(null);
        setDepartamentos([]);
        await getDepartamentos(value);
    };

    const handleDepartamentoChange = (value) => {
        setSelectedDepartamento(value);
    }

    const onFinish = async (values) => {
        const dataToSend = {
            nombre: values.nombre,
            apellidoP: values.apellidoPaterno,
            apellidoM: values.apellidoMaterno,
            correo: values.correo,
            telefono: values.telefono,
            cargoAdministrativo: values.cargo,
            departamento: values.departamento,
            username: values.username,
            password: values.password,
            srol: values.rol,
            superuser: values.rol === 'Superusuario' ? 1 : 0
        };

        try {
            await axios.post(`${process.env.REACT_APP_BACKEND_URI}usuarios/auth/register`, dataToSend, { headers: { Authorization: `Bearer ${token}` } });
            message.success('Usuario registrado exitosamente');
            navigate('/usuarios');
        } catch (error) {
            console.error('Error:', error);
            message.error('Error al registrar el usuario.');
        }
    };

    if (loading) return <LoadingSpinner />;

    return (
        // --- ESTILO AJUSTADO PARA PARECERSE A 'ADD ENLACE' ---
        <div style={{ padding: '24px', marginTop: '64px' }}> {/* Margen superior para el Header */}
            
            <Title level={2}>Registrar Nuevo Usuario</Title>
            <Divider style={{ marginBottom: '24px' }}/>

            {/* Card sin borde para integrarse al fondo, o con borde sutil */}
            <Card bordered={false} style={{ width: '100%', borderRadius: '8px' }}> 
                <Form
                    name="register"
                    layout="vertical"
                    initialValues={{ remember: true }}
                    onFinish={onFinish}
                >
                    {/* SECCIÓN: INFORMACIÓN PERSONAL */}
                    <h4 style={{ color: '#1890ff', marginBottom: '16px' }}>Información Personal</h4>
                    <Row gutter={24}>
                        <Col xs={24} sm={12}>
                            <Form.Item name="nombre" label="Nombre" rules={[{ required: true, message: 'Requerido' }]}>
                                <Input prefix={<UserOutlined />} placeholder="Nombre(s)" />
                            </Form.Item>
                        </Col>
                        <Col xs={24} sm={12}>
                            <Form.Item name="apellidoPaterno" label="Apellido Paterno" rules={[{ required: true, message: 'Requerido' }]}>
                                <Input prefix={<UserOutlined />} placeholder="Apellido Paterno" />
                            </Form.Item>
                        </Col>
                        <Col xs={24} sm={12}>
                            <Form.Item name="apellidoMaterno" label="Apellido Materno" rules={[{ required: true, message: 'Requerido' }]}>
                                <Input prefix={<UserOutlined />} placeholder="Apellido Materno" />
                            </Form.Item>
                        </Col>
                        <Col xs={24} sm={12}>
                            <Form.Item name="telefono" 
                            label="Teléfono" 
                            rules={[{ 
                                required: true, message: '¡Por favor ingresa tu número de teléfono!' },
                                {
                                    pattern: /^[0-9]+$/,
                                    message: '¡Solo se permiten números!'
                                },
                                {
                                    min: 10,
                                    message: 'Debe tener al menos 10 dígitos'
                                },
                                {
                                    max: 15,
                                    message: 'El número es muy largo (máx 15)'
                                }
                                ]}
                            >
                                <Input 
                                    prefix={<PhoneOutlined />} 
                                    placeholder="10 dígitos numericos"
                                    maxLength={15}
                                    onChange={(e) =>{
                                        const { value } = e.target;
                                        const numericValue = value.replace(/[^0-9]/g, '');
                                    }}
                                />
                            </Form.Item>
                        </Col>
                        <Col xs={24} sm={12}>
                            <Form.Item name="correo" label="Correo Electrónico" rules={[{ required: true, type: 'email', message: 'Correo inválido' }]}>
                                <Input prefix={<MailOutlined />} placeholder="ejemplo@email.com" />
                            </Form.Item>
                        </Col>
                    </Row>

                    <Divider dashed />

                    {/* SECCIÓN: UBICACIÓN Y CARGO */}
                    <h4 style={{ color: '#1890ff', marginBottom: '16px' }}>Ubicación y Cargo</h4>
                    <Row gutter={24}>
                        <Col xs={24} sm={12}>
                            <Form.Item name="dependencia" label="Dependencia" rules={[{ required: true, message: 'Requerido' }]}>
                                <Select 
                                    placeholder="Selecciona..." 
                                    onChange={handleDependenciaChange}
                                    options={dependencias}
                                    showSearch
                                    filterOption={(input, option) => (option?.label ?? '').toLowerCase().includes(input.toLowerCase())}
                                    suffixIcon={<BankOutlined />}
                                />
                            </Form.Item>
                        </Col>
                        <Col xs={24} sm={12}>
                            <Form.Item name="direccion" label="Dirección" rules={[{ required: true, message: 'Requerido' }]}>
                                <Select 
                                    placeholder="Selecciona..." 
                                    onChange={handleDireccionChange} 
                                    options={direcciones}
                                    disabled={!selectedDependencia}
                                    value={selectedDireccion}
                                    showSearch
                                    filterOption={(input, option) => (option?.label ?? '').toLowerCase().includes(input.toLowerCase())}
                                    suffixIcon={<EnvironmentOutlined />}
                                />
                            </Form.Item>
                        </Col>
                        <Col xs={24} sm={12}>
                            <Form.Item name="departamento" label="Departamento" rules={[{ required: true, message: 'Requerido' }]}>
                                <Select 
                                    placeholder="Selecciona..." 
                                    onChange={handleDepartamentoChange}
                                    options={departamentos}
                                    disabled={!selectedDireccion}
                                    value={selectedDepartamento}
                                    showSearch
                                    filterOption={(input, option) => (option?.label ?? '').toLowerCase().includes(input.toLowerCase())}
                                    suffixIcon={<TeamOutlined />}
                                />
                            </Form.Item>
                        </Col>
                        <Col xs={24} sm={12}>
                            <Form.Item name="cargo" label="Cargo" rules={[{ required: true, message: 'Requerido' }]}>
                                <Select 
                                    placeholder="Selecciona..." 
                                    showSearch 
                                    filterOption={(input, option) => (option?.children ?? '').toLowerCase().includes(input.toLowerCase())}
                                    suffixIcon={<IdcardOutlined />}
                                >
                                    {cargos.map(c => (
                                        <Option key={c.id || c.idCargo} value={c.id || c.idCargo}>{c.nombre || c.nombreCargo}</Option>
                                    ))}
                                </Select>
                            </Form.Item>
                        </Col>
                    </Row>

                    <Divider dashed />

                    {/* SECCIÓN: CUENTA DE ACCESO */}
                    <h4 style={{ color: '#1890ff', marginBottom: '16px' }}>Datos de Acceso</h4>
                    <Row gutter={24}>
                        <Col xs={24} sm={8}>
                            <Form.Item name="username" label="Nombre de Usuario" rules={[{ required: true, message: 'Requerido' }]}>
                                <Input prefix={<UserOutlined />} />
                            </Form.Item>
                        </Col>
                        <Col xs={24} sm={8}>
                            <Form.Item name="password" label="Contraseña" rules={[{ required: true, message: 'Requerido' }, { validator: validatePassword }]}>
                                <Input.Password prefix={<LockOutlined />} />
                            </Form.Item>
                        </Col>
                        <Col xs={24} sm={8}>
                            <Form.Item name="confirmPassword" label="Confirmar Contraseña" dependencies={['password']} rules={[{ required: true }, validateConfirmPassword]}>
                                <Input.Password prefix={<LockOutlined />} />
                            </Form.Item>
                        </Col>
                        <Col xs={24} sm={8}>
                            <Form.Item 
                            name="rol" 
                            label="Rol de usuario" 
                            rules={[{ required: true, message: '¡Por favor selecciona un rol!'}]}
                            >
                                <Select placeholder="Selecciona el nivel de acceso">
                                    <Option value="Superusuario">Superusuario (Control Total)</Option>
                                    <Option value="Normal">Normal (Editar y Crear)</Option>
                                    <Option value="Lector">Lector (Solo Ver)</Option>
                                </Select>
                            </Form.Item>
                        </Col>
                    </Row>

                    <Divider />

                    <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
                        <Button onClick={() => navigate('/usuarios')}>
                            Cancelar
                        </Button>
                        <Button type="primary" htmlType="submit" size="large">
                            Registrar Usuario
                        </Button>
                    </div>
                </Form>
            </Card>
        </div>
    );
};

export default Register;
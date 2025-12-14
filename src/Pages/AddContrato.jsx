import React, { useState, useEffect } from 'react';
import { Form, Input, Button, Row, Col, Select, DatePicker, message, Card, Typography, Divider } from 'antd';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import Cookies from 'js-cookie';
import LoadingSpinner from "../components/LoadingSpinner";
import { ArrowLeftOutlined, FileProtectOutlined } from '@ant-design/icons';

const { TextArea } = Input;
const { Title } = Typography;

const AddContrato = () => {
    const navigate = useNavigate();
    const [form] = Form.useForm();
    const [loading, setLoading] = useState(true);

    // Estados para los selects
    const [clienteOptions, setClienteOptions] = useState([]);
    const [tipoContratoOptions, setTipoContratoOptions] = useState([]);
    const [versionContratoOptions, setVersionContratoOptions] = useState([]);
    const [tipoInstalacionOptions, setTipoInstalacionOptions] = useState([]);

    // Estados de selección
    const [cliente, setCliente] = useState(null);
    const [tipoContrato, setTipoContrato] = useState(null);
    const [versionContrato, setVersionContrato] = useState(null);
    const [tipoInstalacion, setTipoInstalacion] = useState(null);

    const token = Cookies.get('token'); 

    useEffect(() => {
        const loadData = async () => {
            await Promise.all([fetchClientes(), fetchTipoContratos(), fetchTipoInstalacion()]);
            setLoading(false);
        };
        loadData();
    }, []);

    const fetchClientes = async () => {
        try {
            // Quitamos diagonal por si acaso y verificamos el endpoint
            const response = await axios.get(`${process.env.REACT_APP_BACKEND_URI}enlaces`, { // Cambié a /enlaces general para probar, o usa /estatus/1 si estás seguro
                headers: { Authorization: `Bearer ${token}` }
            });
            
            // Ajuste robusto para leer la respuesta (puede venir en .enlaces o directo)
            const clientes = response.data.enlaces || response.data || [];
            
            setClienteOptions(clientes.map(c => ({ 
                // Buscamos idPersona (nuevo) o id (viejo)
                value: c.idPersona || c.id, 
                label: `${c.nombre} ${c.apellidoP} ${c.apellidoM}` 
            })));
        } catch (error) {
            console.error('Error fetching clients:', error);
            // message.error('Error al cargar clientes'); // Opcional: comentar para no molestar si falla
        }
    };

    const fetchTipoContratos = async () => {
        try {
            const response = await axios.get(`${process.env.REACT_APP_BACKEND_URI}contratos/tipos-contrato`, {
                headers: { Authorization: `Bearer ${token}` }
            });
            // Validación extra
            const lista = response.data.tipoContrato || [];
            setTipoContratoOptions(lista.map(t => ({ value: t.id, label: t.nombre })));
        } catch (error) {
            console.error('Error fetching contract types:', error);
        }
    };

    const fetchVersionesContrato = async (tipoContratoId) => {
        try {
            const response = await axios.get(`${process.env.REACT_APP_BACKEND_URI}contratos/versiones/${tipoContratoId}`, {
                headers: { Authorization: `Bearer ${token}` }
            });
            const lista = response.data.versiones || [];
            setVersionContratoOptions(lista.map(v => ({ value: v.id, label: v.descripcion })));
        } catch (error) {
            console.error('Error fetching versions:', error);
        }
    };

    const fetchTipoInstalacion = async () => {
        try {
            const response = await axios.get(`${process.env.REACT_APP_BACKEND_URI}contratos/tipos-instalacion`, {
                headers: { Authorization: `Bearer ${token}` }
            });
            const lista = response.data.tipoInstalacion || [];
            setTipoInstalacionOptions(lista.map(i => ({ value: i.id, label: i.nombre })));
        } catch (error) {
            console.error('Error fetching installation types:', error);
        }
    };

    const handleTipoContratoChange = (value) => {
        setTipoContrato(value);
        form.setFieldsValue({ versionContrato: null }); 
        setVersionContrato(null);
        fetchVersionesContrato(value);
    };

    const onFinish = async (values) => {
        setLoading(true);
        // Obtener usuario del localStorage
        const userStorage = JSON.parse(localStorage.getItem('user'));
        const userId = userStorage ? userStorage.idUsuario : 1; 

        const dataToSave = {
            persona_id: values.cliente,
            estatus: 1,
            descripcion: values.descripcion,
            fechaContrato: values.fechaContrato.format('YYYY-MM-DD'),
            id_user: userId, // Usamos el ID real del usuario logueado
            id_versionContrato: values.versionContrato,
            ubicacion: values.tipoInstalacion,
            id_tipoContrato: values.tipoContrato,
        };

        try {
            const response = await axios.post(`${process.env.REACT_APP_BACKEND_URI}contratos`, dataToSave, {
                headers: { Authorization: `Bearer ${token}` }
            });
            if (response.status === 201 || response.status === 200) {
                message.success('Contrato creado correctamente');
                navigate('/contratos');
            } else {
                throw new Error('Error creating contract');
            }
        } catch (error) {
            console.error('Error:', error);
            message.error('Hubo un error al crear el contrato');
        } finally {
            setLoading(false);
        }
    };

    if (loading) return <LoadingSpinner />;

    return (
        <div>
            {/* Encabezado fuera de la tarjeta */}
            <div style={{ display: 'flex', alignItems: 'center', marginBottom: '20px' }}>
                <Button 
                    icon={<ArrowLeftOutlined />} 
                    onClick={() => navigate('/contratos')} 
                    style={{ marginRight: '15px', border: 'none', background: 'transparent' }}
                />
                <Title level={2} style={{ margin: 0, color: '#009885' }}>Nuevo Contrato</Title>
            </div>

            <Card bordered={false} style={{ borderRadius: '12px', boxShadow: '0 4px 12px rgba(0,0,0,0.05)' }}>
                <Form form={form} layout="vertical" onFinish={onFinish}>
                    <Row gutter={24}>
                        <Col xs={24} md={12}>
                            <Form.Item label="Cliente" name="cliente" rules={[{ required: true, message: 'Seleccione un cliente' }]}>
                                <Select 
                                    size="large" 
                                    placeholder="Selecciona el cliente" 
                                    options={clienteOptions} 
                                    showSearch 
                                    filterOption={(input, option) => (option?.label ?? '').toLowerCase().includes(input.toLowerCase())}
                                />
                            </Form.Item>
                        </Col>
                        <Col xs={24} md={12}>
                            <Form.Item label="Tipo de Contrato" name="tipoContrato" rules={[{ required: true, message: 'Seleccione un tipo' }]}>
                                <Select 
                                    size="large" 
                                    placeholder="Nuevo / Renovación..." 
                                    options={tipoContratoOptions} 
                                    onChange={handleTipoContratoChange} 
                                />
                            </Form.Item>
                        </Col>
                    </Row>

                    <Row gutter={24}>
                        <Col xs={24} md={12}>
                            <Form.Item label="Fecha de Contrato" name="fechaContrato" rules={[{ required: true, message: 'Seleccione la fecha' }]}>
                                <DatePicker size="large" style={{ width: '100%' }} />
                            </Form.Item>
                        </Col>
                        <Col xs={24} md={12}>
                            <Form.Item label="Versión de Contrato" name="versionContrato" rules={[{ required: true, message: 'Seleccione la versión' }]}>
                                <Select 
                                    size="large" 
                                    placeholder="Selecciona la versión" 
                                    options={versionContratoOptions} 
                                    disabled={!tipoContrato} 
                                />
                            </Form.Item>
                        </Col>
                    </Row>

                    <Row gutter={24}>
                        <Col xs={24} md={12}>
                            <Form.Item label="Tipo de Instalación" name="tipoInstalacion" rules={[{ required: true, message: 'Seleccione instalación' }]}>
                                <Select 
                                    size="large" 
                                    placeholder="Fibra / Antena..." 
                                    options={tipoInstalacionOptions} 
                                />
                            </Form.Item>
                        </Col>
                        <Col xs={24} md={12}>
                            <Form.Item label="Descripción" name="descripcion" rules={[{ required: true, message: 'Ingrese descripción' }]}>
                                <TextArea rows={2} size="large" placeholder="Detalles del contrato..." />
                            </Form.Item>
                        </Col>
                    </Row>

                    <Divider />

                    <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '15px' }}>
                        <Button size="large" onClick={() => navigate('/contratos')}>Cancelar</Button>
                        <Button 
                            type="primary" 
                            htmlType="submit" 
                            size="large" 
                            icon={<FileProtectOutlined />}
                            style={{ backgroundColor: '#009885', borderColor: '#009885' }}
                        >
                            Guardar Contrato
                        </Button>
                    </div>
                </Form>
            </Card>
        </div>
    );
};

export default AddContrato;
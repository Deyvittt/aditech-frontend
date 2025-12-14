import React, { useState, useEffect, useCallback } from 'react'; // <-- Importamos useCallback
import {
    Form, Input, Button, Row, Col, DatePicker, message, Select,
    Typography, Divider, Popconfirm
} from 'antd';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeftOutlined, DeleteOutlined, ExclamationCircleOutlined } from '@ant-design/icons';
import axios from 'axios';
import Cookies from 'js-cookie';
import { jwtDecode } from 'jwt-decode';
import moment from 'moment';
import "../Styles/contrato.css"
import EnlaceInfo from '../components/EnlaceInfo';
import LoadingSpinner from "../components/LoadingSpinner"; 

const { TextArea } = Input;
const { Option } = Select;
const { Title } = Typography;

const ESTATUS_OPTIONS = [
    { value: 1, label: 'Activo' },
    { value: 3, label: 'Inactivo' } 
];

const ViewContrato = () => {
    const navigate = useNavigate();
    const { id } = useParams();
    const [form] = Form.useForm();
    const [userRole, setUserRole] = useState(null);
    const [isEditing, setIsEditing] = useState(false);
    const [tipoContratoOptions, setTipoContratoOptions] = useState([]);
    const [versionContratoOptions, setVersionContratoOptions] = useState([]);
    const [tipoInstalacionOptions, setTipoInstalacionOptions] = useState([]);
    const [loading, setLoading] = useState(true);
    const [enlaceId, setEnlaceId] = useState(null); 
    const token = Cookies.get('token');

    // --- FUNCIONES DE FETCH (MOVIMIENTOS CON useCallback) ---
    // Envolvemos las funciones en useCallback para que no cambien en cada render
    // y podamos usarlas de forma segura en useEffect.

    const fetchTipoContratos = useCallback(async () => {
        try {
            const response = await axios.get(`${process.env.REACT_APP_BACKEND_URI}contratos/tipos-contrato`, {
                headers: { Authorization: `Bearer ${token}` }
            });
            const tiposContrato = response.data.tipoContrato;
            const tiposContratoMapped = tiposContrato.map(tipo => ({
                value: tipo.id, label: tipo.nombre
            }));
            setTipoContratoOptions(tiposContratoMapped);
            return tiposContratoMapped; // Devolvemos los datos
        } catch (error) { 
            console.error('Error al obtener los tipos de contrato:', error);
            message.error('Hubo un error al obtener los tipos de contrato');
            return []; // Devolvemos vacío
        }
    }, [token]); // Depende del token

    const fetchTipoInstalacion = useCallback(async () => {
        try {
            const response = await axios.get(`${process.env.REACT_APP_BACKEND_URI}contratos/tipos-instalacion`, {
                headers: { Authorization: `Bearer ${token}` }
            });
            const tipoInstalacion = response.data.tipoInstalacion;
            const tipoInstalacionMapped = tipoInstalacion.map(instalacion => ({
                value: instalacion.id, label: instalacion.nombre
            }));
            setTipoInstalacionOptions(tipoInstalacionMapped);
            return tipoInstalacionMapped; // Devolvemos los datos
        } catch (error) { 
            console.error('Error al obtener los tipos de instalación:', error);
            message.error('Hubo un error al obtener los tipos de instalación');
            return []; // Devolvemos vacío
        }
    }, [token]); // Depende del token

    const fetchVersionesContrato = useCallback(async (tipoContratoId) => {
        if (!tipoContratoId) return []; // No hacemos fetch si no hay ID
        try {
            const response = await axios.get(`${process.env.REACT_APP_BACKEND_URI}contratos/versiones/${tipoContratoId}`, {
                headers: { Authorization: `Bearer ${token}` }
            });
            const versiones = response.data.versiones;
            const versionesMapped = versiones.map(version => ({
                value: version.id, label: version.descripcion
            }));
            setVersionContratoOptions(versionesMapped);
            return versionesMapped; 
        } catch (error) { 
            console.error('Error al obtener las versiones de contrato:', error);
            message.error('Hubo un error al obtener las versiones de contrato');
            return []; 
        }
    }, [token]); // Depende del token

    // --- useEffect PRINCIPAL (REESTRUCTURADO) ---
    useEffect(() => {
        // 1. Leer el Rol
        const userData = localStorage.getItem('user');
        if (userData) {
            try {
                const user = JSON.parse(userData);
                setUserRole(user.rol); 
            } catch (e) { console.error("Error al parsear datos de usuario:", e); }
        }

        // 2. Función async para cargar TODO en orden
        const loadAllData = async () => {
            setLoading(true);
            try {
                // 2a. Cargar catálogos primero
                const [tiposContrato, tiposInstalacion] = await Promise.all([
                    fetchTipoContratos(),
                    fetchTipoInstalacion()
                ]);

                // 2b. Cargar el contrato (¡usando la ruta /:id que corregimos en el repo!)
                const response = await axios.get(`${process.env.REACT_APP_BACKEND_URI}contratos/${id}`, {
                    headers: { Authorization: `Bearer ${token}` }
                });
                
                const contratoData = response.data.contrato;
                if (!contratoData) {
                    message.error('Error: No se encontró el contrato.');
                    setLoading(false);
                    return;
                }
                
                // 2c. Cargar las versiones del contrato específico
                if (contratoData.id_tipoContrato) {
                    await fetchVersionesContrato(contratoData.id_tipoContrato);
                }

                // 2d. ¡Ahora sí! Llenar el formulario (ya tenemos todos los datos)
                form.setFieldsValue({
                    cliente: `${contratoData.nombreEnlace} ${contratoData.apellidoPEnlace} ${contratoData.apellidoMEnlace}`,
                    tipoContrato: contratoData.id_tipoContrato,
                    fechaContrato: moment(contratoData.fechaContrato),
                    versionContrato: contratoData.id_versionContrato,
                    tipoInstalacion: contratoData.ubicacion, // El ID de la instalación
                    descripcion: contratoData.descripcion,
                    estatus: contratoData.estatus,
                });
                
                setEnlaceId(contratoData.enlaceId); 

            } catch (error) {
                console.error('Error al cargar datos de la página:', error);
                message.error('Hubo un error al cargar los datos. Por favor, recarga.');
            } finally {
                setLoading(false);
            }
        };

        loadAllData(); // Ejecutamos la carga

    }, [id, token, navigate, form, fetchTipoContratos, fetchTipoInstalacion, fetchVersionesContrato]); // Incluimos las funciones de useCallback

    
    // (handleTipoContratoChange se queda igual)
    const handleTipoContratoChange = (selectedValue) => {
        form.setFieldsValue({ versionContrato: null });
        fetchVersionesContrato(selectedValue);
    };

    // --- ¡handleSave CORREGIDO! (Manda los 9 parámetros) ---
    const handleSave = async () => {
        try {
            const values = await form.validateFields();
            
            const decodedToken = jwtDecode(token); 
            const userId = decodedToken.idUsuario || decodedToken.id; 

            const dataToSave = {
                enlaceId: enlaceId,                       // 1.
                estatus: values.estatus,                  // 2.
                descripcion: values.descripcion,            // 3.
                fechaContrato: values.fechaContrato.format('YYYY-MM-DD'), // 4.
                userId: userId,                         // 5.
                id_versionContrato: values.versionContrato,   // 6.
                ubicacion: values.tipoInstalacion,      // 7.
                id_tipoContrato: values.tipoContrato,       // 8.
                // El 9no es 'contratoId', que se pasa en la URL (PATCH /contratos/:id)
            };

            const response = await axios.patch(`${process.env.REACT_APP_BACKEND_URI}contratos/${id}`, dataToSave, {
                headers: { Authorization: `Bearer ${token}` }
            });

            if (response.status === 200) {
                message.success('Contrato actualizado correctamente');
                setIsEditing(false);
            } else {
                message.error('Error al actualizar el contrato');
            }
        } catch (error) {
            console.error('Error al actualizar el contrato:', error);
            if (error.response) {
                console.error('Detalles del error:', error.response.data);
                message.error(`Error: ${error.response.data.msg || 'No se pudo actualizar'}`);
            } else {
                message.error('Hubo un error al actualizar el contrato. Por favor, inténtalo de nuevo.');
            }
        }
    };

    // (handleDelete y handleCancel se quedan igual)
    const handleDelete = async () => { /* ... tu código ... */ };
    const handleCancel = () => { /* ... tu código ... */ };

    if (loading) {
        return <LoadingSpinner/>;
    }

    return (
        <>
            
            <div style={{ marginTop: '80px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <Title level={3} style={{ margin: 0 }}>Detalles del contrato</Title>
                    <Button type="text" icon={<ArrowLeftOutlined />} onClick={() => navigate('/contratos')}>
                        Volver
                    </Button>
                </div>
                <Divider/>
                <Form form={form} layout="vertical">
                    <Row gutter={24}>
                        <Col span={24}>
                            <Form.Item label="Cliente" name="cliente">
                                <Input disabled />
                            </Form.Item>
                        </Col>
                        <Col span={12}>
                            <Form.Item label="Fecha de contrato" name="fechaContrato">
                                <DatePicker style={{ width: '100%' }} disabled={!isEditing} />
                            </Form.Item>
                        </Col>
                        <Col span={12}>
                            <Form.Item label="Tipo de contrato" name="tipoContrato">
                                <Select disabled={!isEditing} onChange={handleTipoContratoChange} options={tipoContratoOptions} />
                            </Form.Item>
                        </Col>
                    </Row>
                    <Row gutter={24}>
                        <Col span={12}>
                            <Form.Item label="Tipo de instalación" name="tipoInstalacion">
                                <Select disabled={!isEditing} options={tipoInstalacionOptions} />
                            </Form.Item>
                        </Col>
                        <Col span={12}>
                            <Form.Item label="Versión de Contrato" name="versionContrato">
                                <Select disabled={!isEditing} options={versionContratoOptions} />
                            </Form.Item>
                        </Col>
                        
                        <Col span={12}>
                            <Form.Item label="Estatus" name="estatus">
                                <Select
                                    disabled={!isEditing}
                                    options={ESTATUS_OPTIONS}
                                    placeholder="Selecciona un estatus"
                                />
                            </Form.Item>
                        </Col>

                        <Col span={12}>
                            <Form.Item label="Descripción" name="descripcion">
                                <TextArea rows={4} disabled={!isEditing} />
                            </Form.Item>
                        </Col>

                        {/* --- Lógica de Roles para Botones --- */}
                        <Col span={12} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                            {!isEditing ? (
                                <>
                                    {(userRole === 'Superusuario' || userRole === 'Normal') && (
                                        <Button type="primary" onClick={() => setIsEditing(true)} style={{ flex: 1, marginRight: 8 }}>
                                            Actualizar
                                        </Button>
                                    )}
                                    <Button danger type="text" onClick={handleCancel} style={{ flex: 1, marginLeft: (userRole === 'Lector' || userRole === null ? 0 : 8) }}>
                                        Volver
                                    </Button>
                                </>
                            ) : (
                                <>
                                    <Button type="primary" onClick={handleSave} style={{ flex: 1, marginRight: 8 }}>
                                        Guardar
                                    </Button>
                                    <Button danger type="text" onClick={handleCancel} style={{ flex: 1 }}>
                                        Cancelar
                                    </Button>
                                </>
                            )}
                        </Col>
                    </Row>
                </Form>
                
                <div style={{marginTop: '24px'}}>
                    {enlaceId && <EnlaceInfo enlaceId={enlaceId} />}
                </div>

                {/* --- Lógica de Roles para Eliminar --- */}
                {userRole === 'Superusuario' && (
                    <div style={{ textAlign: 'center', marginTop: '24px' }}>
                        <Popconfirm
                            title="¿Estás seguro de que deseas eliminar este Contrato?"
                            icon={<ExclamationCircleOutlined style={{ color: 'red' }} />}
                            onConfirm={handleDelete}
                            okText="Sí"
                            cancelText="No"
                            okButtonProps={{ danger: true }}
                        >
                            <Button danger icon={<DeleteOutlined />}>
                                Eliminar Contrato
                            </Button>
                        </Popconfirm>
                    </div>
                )}
            </div>
        </>
    );
};

export default ViewContrato;
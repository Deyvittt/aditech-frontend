import React, { useState, useEffect } from 'react';
import InputMask from 'react-input-mask';
import { Form, Input, Button, Row, Col, Select, DatePicker, message, Card,TimePicker } from 'antd';
import { UploadOutlined, CheckCircleOutlined, ClockCircleOutlined, ToolOutlined, SettingOutlined } from '@ant-design/icons';
import axios from 'axios';
import moment from 'moment';
import { useNavigate, useParams } from "react-router-dom";
import Cookies from "js-cookie";
import { jwtDecode } from "jwt-decode";
import LoadingSpinner from "../components/LoadingSpinner";

const { TextArea } = Input;

// Reutilizamos el selector de tarjetas del formulario de "Agregar"
const CustomCardSelector = ({ option, selectedValue, onChange, icon, disabled }) => {
    const id = option.id;
    const isSelected = selectedValue === id;
    const getColors = () => {
        if (option.nombre === 'Concluido') return { border: '#52c41a', background: '#f6ffed' };
        if (option.nombre === 'En Seguimiento') return { border: '#fa8c16', background: '#fff2e8' };
        return { border: '#1677ff', background: '#e6f4ff' };
    };
    const colors = getColors();

    const baseStyle = {
        width: '100%', height: '100%', display: 'flex', flexDirection: 'column',
        alignItems: 'center', justifyContent: 'center',
        cursor: disabled ? 'not-allowed' : 'pointer',
        transition: 'all 0.2s ease-in-out', textAlign: 'center', padding: '8px',
        border: `2px solid ${isSelected ? colors.border : '#d9d9d9'}`,
        backgroundColor: isSelected ? colors.background : '#ffffff',
        opacity: disabled && !isSelected ? 0.6 : 1,
        borderRadius: '8px',
    };

    return (
        <Col key={id} xs={24} sm={12} md={8} lg={6} style={{ minHeight: '90px' }}>
            <div onClick={() => !disabled && onChange(id)} style={baseStyle}>
                <div style={{ fontSize: '24px', color: isSelected ? colors.border : 'rgba(0,0,0,0.65)' }}>{icon}</div>
                <div style={{ color: isSelected ? colors.border : 'rgba(0,0,0,0.88)', marginTop: '4px' }}>{option.nombre}</div>
            </div>
        </Col>
    );
};

const ViewServicio = () => {
    const { id } = useParams();
    const navigate = useNavigate();
    const [loading, setLoading] = useState(true);
    const token = Cookies.get('token');
    const [editMode, setEditMode] = useState(false);
    const [form] = Form.useForm();
    
    // Estados para los valores seleccionados en las tarjetas
    const [tipoActividadValue, setTipoActividadValue] = useState(null);
    const [tipoServicioValue, setTipoServicioValue] = useState(null);
    const [estadoServicioValue, setEstadoServicioValue] = useState(null);

    // Estados para las listas de opciones de los catálogos
    const [tipoActividadOptions, setTipoActividadOptions] = useState([]);
    const [tipoServicioOptions, setTipoServicioOptions] = useState([]);
    const [estadoServicioOptions, setEstadoServicioOptions] = useState([]);
    const [ubicacionOptions, setUbicacionOptions] = useState([]);
    const [tiposEnvioOptions, setTiposEnvioOptions] = useState([]);

    let userRole = '';
    if (token) {
        const decoded = jwtDecode(token);
        userRole = decoded.rol;
    }

    useEffect(() => {
        const fetchInitialData = async () => {
            try {
                const servicioRes = await axios.get(`${process.env.REACT_APP_BACKEND_URI}servicios/detallados/${id}`, { headers: { Authorization: `Bearer ${token}` } });
                const servicio = servicioRes.data;

                // Llenar el formulario con los datos recibidos
                form.setFieldsValue({
                    solicitante: servicio.nombreSolicitante,
                    receptor: servicio.nombreReceptor,
                    fechaInicio: moment(servicio.fechaInicio),
                    fechaTermino: moment(servicio.fechaTermino),
                    horaInicio: servicio.horaInicio ? moment(servicio.horaInicio, 'HH:mm:ss') : null,
                    horaTermino: servicio.horaTermino ? moment(servicio.horaTermino, 'HH:mm:ss') : null,
                    descripcionFalla: servicio.descripcionFalla,
                    descripcionActividad: servicio.descripcionActividad,
                    observaciones: servicio.observaciones,
                    ubicacion: servicio.direccionId,
                    envio: servicio.tipoEnvioId,
                });
                
                // Establecer el estado inicial de las tarjetas selectoras
                setTipoActividadValue(servicio.tipoActividadId);
                setTipoServicioValue(servicio.tipoServicioId);
                setEstadoServicioValue(servicio.estadoServicioId);

                // Cargar catálogos para el modo de edición
                const [actividadRes, servicioTipoRes, estadoRes, ubicacionesRes, envioRes] = await Promise.all([
                    axios.get(`${process.env.REACT_APP_BACKEND_URI}servicios/tipos/actividad`, { headers: { Authorization: `Bearer ${token}` } }),
                    axios.get(`${process.env.REACT_APP_BACKEND_URI}servicios/tipos/servicio`, { headers: { Authorization: `Bearer ${token}` } }),
                    axios.get(`${process.env.REACT_APP_BACKEND_URI}servicios/tipos/estados-servicio`, { headers: { Authorization: `Bearer ${token}` } }),
                    axios.get(`${process.env.REACT_APP_BACKEND_URI}servicios/catalogos/ubicaciones`, { headers: { Authorization: `Bearer ${token}` } }),
                    axios.get(`${process.env.REACT_APP_BACKEND_URI}servicios/catalogos/tipos-envio`, { headers: { Authorization: `Bearer ${token}` } })
                ]);

                setTipoActividadOptions(actividadRes.data.tipos);
                setTipoServicioOptions(servicioTipoRes.data.tipos);
                setEstadoServicioOptions(estadoRes.data.estados);
                setUbicacionOptions(ubicacionesRes.data.ubicaciones);
                setTiposEnvioOptions(envioRes.data.tiposEnvio);

            } catch (error) {
                console.error('Error al obtener los datos del servicio:', error);
                message.error('Error al cargar los datos. Por favor, inténtelo de nuevo.');
            } finally {
                setLoading(false);
            }
        };

        fetchInitialData();
    }, [id, token, form]);
    
    const onFinish = async (Values) => {
        setLoading(true);

        const decodedToken = jwtDecode(token);
        const userId = decodedToken.id;

        const updateData = {

            nombreSolicitante:Values.solicitante,
            nombreReceptor:Values.receptor,

            fechaInicio: Values.fechaInicio ? Values.fechaInicio.format('YYYY-MM-DD') : null,
            fechaTermino: Values.fechaTermino ? Values.fechaTermino.format('YYYY-MM-DD') : null,
            horaInicio: Values.horaInicio ? Values.horaInicio.format('HH:mm:ss') : null,
            horaTermino: Values.horaTermino ? Values.horaTermino.format('HH:mm:ss') : null,
            descripcionFalla: Values.descripcionFalla,
            descripcionActividad: Values.descripcionActividad,
            observaciones: Values.observaciones,

            tipoEnvioId: Values.envio,
            direccionId: Values.ubicacion,

            tipoActividadId: tipoActividadValue,
            tipoServicioId: tipoServicioValue,
            estadoServicioId: estadoServicioValue,

            updatedByUserId: userId
        };
        
        try{
            await axios.patch(
                `${process.env.REACT_APP_BACKEND_URI}servicios/${id}`,
                updateData,
                { headers: { Authorization: `Bearer ${token}` } }
            );

            message.success('¡Servicio actualizado exitosamente!');
            setEditMode(false);
        } catch (error){
            console.error('Error al actualizar el servicio:', error);
            const errorMsg = error.response?.data?.error || error.response?.data?.sqlMessage || 'Error desconocido al actualizar';
            message.error(`Error al actualizar: ${errorMsg}`);

        } finally{
            setLoading(false);
        }
    };

    const handleCancel = () => navigate('/servicios');
    const getIconForServicio = (nombre) => (nombre === 'Instalación' ? <ToolOutlined /> : <SettingOutlined />);
    const getIconForEstado = (nombre) => (nombre === 'Concluido' ? <CheckCircleOutlined /> : <ClockCircleOutlined />);

    if (loading) return <LoadingSpinner />;

    return (
        <Form form={form} layout="vertical" onFinish={onFinish} style={{ width: '100%', padding: '24px' }}>
            <h2>Detalles del Servicio</h2>
            {/* Aquí replicamos la estructura del formulario de 'Agregar' */}
            <Card title="Información General" style={{ marginBottom: '24px' }}>
                <Row gutter={16}>
                    <Col span={12}><Form.Item name="solicitante" label="Solicitante"><Input readOnly /></Form.Item></Col>
                    <Col span={12}><Form.Item name="receptor" label="Receptor"><Input readOnly /></Form.Item></Col>
                    <Col span={12}><Form.Item name="fechaInicio" label="Fecha de Inicio"><DatePicker style={{ width: '100%' }} disabled={!editMode} /></Form.Item></Col>
                    <Col span={12}><Form.Item name="fechaTermino" label="Fecha de Término"><DatePicker style={{ width: '100%' }} disabled={!editMode} /></Form.Item></Col>
                    <Col span={12}><Form.Item name="horaInicio" label="Hora de Inicio"><TimePicker style={{ width: '100%' }} format="HH:mm" disabled={!editMode} /></Form.Item></Col>
                    <Col span={12}><Form.Item name="horaTermino" label="Hora de Término"><TimePicker style={{ width: '100%' }} format="HH:mm" disabled={!editMode} /></Form.Item></Col>
                    <Col span={12}><Form.Item name="envio" label="Envío"><Select options={tiposEnvioOptions.map(e => ({ value: e.id, label: e.nombre }))} disabled={!editMode} /></Form.Item></Col>
                    <Col span={12}><Form.Item name="ubicacion" label="Ubicación"><Select options={ubicacionOptions.map(u => ({ value: u.id, label: u.nombre }))} disabled={!editMode} /></Form.Item></Col>
                </Row>
            </Card>

            <Card title="Diagnóstico y Solución">
                <Row gutter={[16, 24]}>
                    <Col span={24}>
                        <div className="ant-form-item">
                            <label className="ant-form-item-label">Tipo de Actividad (Diagnóstico)</label>
                            <Row gutter={[8, 8]}>
                                {tipoActividadOptions.map(option => (
                                    <CustomCardSelector key={option.id} option={option} selectedValue={tipoActividadValue} onChange={setTipoActividadValue} icon={"🔧"} disabled={!editMode} />
                                ))}
                            </Row>
                        </div>
                    </Col>
                    <Col span={24}><Form.Item name="descripcionFalla" label="Descripción de la Falla"><TextArea rows={4} readOnly={!editMode} /></Form.Item></Col>
                    <Col span={24}>
                        <div className="ant-form-item">
                            <label className="ant-form-item-label">Tipo de Servicio</label>
                            <Row gutter={[16, 16]}>
                                {tipoServicioOptions.map(option => (
                                    <CustomCardSelector key={option.id} option={option} selectedValue={tipoServicioValue} onChange={setTipoServicioValue} icon={getIconForServicio(option.nombre)} disabled={!editMode} />
                                ))}
                            </Row>
                        </div>
                    </Col>
                    <Col span={24}><Form.Item name="descripcionActividad" label="Descripción de la Actividad Realizada"><TextArea rows={4} readOnly={!editMode} /></Form.Item></Col>
                    <Col span={24}>
                        <div className="ant-form-item">
                            <label className="ant-form-item-label">Estado de Servicio</label>
                            <Row gutter={[16, 16]}>
                                {estadoServicioOptions.map(option => (
                                    <CustomCardSelector key={option.id} option={option} selectedValue={estadoServicioValue} onChange={setEstadoServicioValue} icon={getIconForEstado(option.nombre)} disabled={!editMode} />
                                ))}
                            </Row>
                        </div>
                    </Col>
                    <Col span={24}><Form.Item name="observaciones" label="Observaciones del servicio"><TextArea rows={4} readOnly={!editMode} /></Form.Item></Col>
                </Row>
            </Card>
            
            <Form.Item style={{ marginTop: '24px' }}>
                {userRole !== 'Lector' && (
                <Button type="primary" onClick={() => editMode ? form.submit() : setEditMode(true)} style={{ marginRight: '12px' }}>
                    {editMode ? 'Guardar Cambios' : 'Actualizar Servicio'}
                </Button>
                )}
                <Button onClick={handleCancel}>Volver a la Lista</Button>
            </Form.Item>
        </Form>
    );
};

export default ViewServicio;
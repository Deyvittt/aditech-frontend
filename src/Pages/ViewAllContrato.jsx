import React, { useState, useEffect } from 'react';
import { Form, Input, Button, Row, Col, DatePicker, message, Select, Typography, Divider, Popconfirm, Tag } from 'antd';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeftOutlined, DeleteOutlined, ExclamationCircleOutlined, CheckCircleOutlined, ExclamationCircleOutlined as WarningOutlined, CloseCircleOutlined, QuestionCircleOutlined } from '@ant-design/icons';
import axios from 'axios';
import Cookies from 'js-cookie';
import moment from 'moment';
import "../Styles/contrato.css";
import EnlaceInfo from '../components/EnlaceInfo';
import ContratoTable from "../components/ContratoTable";
import LoadingSpinner from "../components/LoadingSpinner";

const { TextArea } = Input;
const { Title, Text } = Typography;

const ViewAllContrato = () => {
    const navigate = useNavigate();
    const { id } = useParams();
    const [form] = Form.useForm();

    const [isEditing, setIsEditing] = useState(false);
    const [tipoContratoOptions, setTipoContratoOptions] = useState([]);
    const [versionContratoOptions, setVersionContratoOptions] = useState([]);
    const [tipoInstalacionOptions, setTipoInstalacionOptions] = useState([]);
    const [loading, setLoading] = useState(true);
    const [optionsLoaded, setOptionsLoaded] = useState(false);
    const [enlaceId, setEnlaceId] = useState(null);
    const [estatus, setEstatus] = useState(null);

    const token = Cookies.get('token');

    useEffect(() => {
        const loadData = async () => {
            await fetchTipoContratos();
            await fetchTipoInstalacion();
            setOptionsLoaded(true);
        };

        loadData();
    }, [id]);

    useEffect(() => {
        if (optionsLoaded) {
            fetchContrato();
        }
    }, [optionsLoaded]);

    const fetchContrato = async () => {
        try {
            // --- CORRECCIÓN AQUÍ: Quitamos "/detallados" ---
            // Antes: .../contratos/detallados/${id}
            // Ahora: .../contratos/${id}
            const response = await axios.get(`${process.env.REACT_APP_BACKEND_URI}contratos/${id}`, {
                headers: {
                    Authorization: `Bearer ${token}`
                }
            });
            const contratoData = response.data.contrato || response.data; // Seguro por si acaso

            if (!contratoData) throw new Error("No se encontraron datos");

            // Buscamos el objeto completo del tipo de contrato para asegurar el match
            // A veces viene como ID y a veces como nombre, ajustamos la lógica
            const tipoContrato = tipoContratoOptions.find(
                option => option.label === contratoData.tipoContrato || option.value === contratoData.id_tipoContrato
            );

            form.setFieldsValue({
                cliente: `${contratoData.nombreEnlace} ${contratoData.apellidoPEnlace} ${contratoData.apellidoMEnlace}`,
                tipoContrato: tipoContrato ? tipoContrato.value : contratoData.id_tipoContrato,
                fechaContrato: contratoData.fechaContrato ? moment(contratoData.fechaContrato) : null,
                versionContrato: contratoData.id_versionContrato || contratoData.versionContrato, // Preferimos ID si existe
                tipoInstalacion: contratoData.ubicacion, // Aquí 'ubicacion' suele ser el ID
                descripcion: contratoData.descripcion,
            });

            // Si tenemos el tipo, cargamos sus versiones
            if (tipoContrato) {
                fetchVersionesContrato(tipoContrato.value);
            } else if (contratoData.id_tipoContrato) {
                fetchVersionesContrato(contratoData.id_tipoContrato);
            }

            setEnlaceId(contratoData.enlaceId);
            setEstatus(contratoData.estatus);
            setLoading(false);

        } catch (error) {
            console.error('Error al obtener el contrato:', error);
            message.error('Hubo un error al obtener el contrato');
            setLoading(false);
        }
    };

    const fetchTipoContratos = async () => {
        try {
            const response = await axios.get(`${process.env.REACT_APP_BACKEND_URI}contratos/tipos-contrato`, {
                headers: { Authorization: `Bearer ${token}` }
            });
            const tiposContrato = response.data.tipoContrato;
            const tiposContratoMapped = tiposContrato.map(tipo => ({
                value: tipo.id,
                label: tipo.nombre
            }));
            setTipoContratoOptions(tiposContratoMapped);
        } catch (error) {
            console.error('Error tipos contrato:', error);
        }
    };

    const fetchVersionesContrato = async (tipoContratoId) => {
        try {
            const response = await axios.get(`${process.env.REACT_APP_BACKEND_URI}contratos/versiones/${tipoContratoId}`, {
                headers: { Authorization: `Bearer ${token}` }
            });
            const versiones = response.data.versiones;
            const versionesMapped = versiones.map(version => ({
                value: version.id,
                label: version.descripcion
            }));
            setVersionContratoOptions(versionesMapped);
        } catch (error) {
            console.error('Error versiones:', error);
        }
    };

    const fetchTipoInstalacion = async () => {
        try {
            const response = await axios.get(`${process.env.REACT_APP_BACKEND_URI}contratos/tipos-instalacion`, {
                headers: { Authorization: `Bearer ${token}` }
            });
            const tipoInstalacion = response.data.tipoInstalacion;
            const tipoInstalacionMapped = tipoInstalacion.map(instalacion => ({
                value: instalacion.id,
                label: instalacion.nombre
            }));
            setTipoInstalacionOptions(tipoInstalacionMapped);
        } catch (error) {
            console.error('Error tipos instalacion:', error);
        }
    };

    const handleTipoContratoChange = (selectedValue) => {
        form.setFieldsValue({ versionContrato: null });
        fetchVersionesContrato(selectedValue);
    };

    const handleSave = async () => {
        try {
            const values = await form.validateFields();
            
            // Lógica para enviar IDs correctamente
            const dataToSave = {
                descripcion: values.descripcion,
                fechaContrato: values.fechaContrato.format('YYYY-MM-DD'),
                ubicacion: values.tipoInstalacion, // Asumiendo que el select tiene el ID
                id_tipoContrato: values.tipoContrato,
                id_versionContrato: values.versionContrato,
            };

            const response = await axios.patch(`${process.env.REACT_APP_BACKEND_URI}contratos/${id}`, dataToSave, {
                headers: { Authorization: `Bearer ${token}` }
            });

            if (response.status === 200) {
                message.success('Contrato actualizado correctamente');
                setIsEditing(false);
                fetchContrato(); // Recargar datos para confirmar
            } else {
                message.error('Error al actualizar el contrato');
            }
        } catch (error) {
            console.error('Error update:', error);
            message.error('Error al actualizar el contrato.');
        }
    };

    const handleDelete = async () => {
        try {
            const response = await axios.delete(`${process.env.REACT_APP_BACKEND_URI}contratos/${id}`, {
                headers: { Authorization: `Bearer ${token}` },
            });
            if (response.status === 200) {
                message.success('Contrato eliminado correctamente');
                navigate('/allContratos'); // Redirigir al borrar
            } else {
                message.error('Error al eliminar el contrato.');
            }
        } catch (error) {
            console.error('Error delete:', error);
            message.error('Hubo un error al eliminar el contrato.');
        }
    };

    const handleRestore = async () => {
        try {
            const response = await axios.patch(`${process.env.REACT_APP_BACKEND_URI}contratos/restore/deleted`, {
                contratoId: id
            }, {
                headers: { Authorization: `Bearer ${token}` }
            });

            if (response.status === 200) {
                message.success('Contrato restaurado correctamente');
                fetchContrato();
            }
        } catch (error) {
            message.error('Error al restaurar el contrato.');
        }
    };

    const handleFinalize = async () => {
        try {
            const response = await axios.patch(`${process.env.REACT_APP_BACKEND_URI}contratos/${id}`, {
                estatus: 2
            }, {
                headers: { Authorization: `Bearer ${token}` }
            });

            if (response.status === 200) {
                message.success('Contrato finalizado correctamente');
                fetchContrato();
            }
        } catch (error) {
            message.error('Error al finalizar el contrato.');
        }
    };

    const handleCancel = () => {
        if (isEditing) {
            setIsEditing(false);
            fetchContrato(); // Restaurar valores originales
        } else {
            navigate('/allContratos');
        }
    };

    const renderStatusTag = (estatus) => {
        switch (Number(estatus)) {
            case 1: return <Tag color="green" icon={<CheckCircleOutlined />}> ACTIVO </Tag>;
            case 2: return <Tag color="orange" icon={<WarningOutlined />}> INACTIVO </Tag>;
            case 3: return <Tag color="red" icon={<CloseCircleOutlined />}> ELIMINADO </Tag>;
            default: return <Tag color="gray" icon={<QuestionCircleOutlined />}> DESCONOCIDO </Tag>;
        }
    };

    if (loading) return <LoadingSpinner />;

    return (
        <>
            <div style={{padding:"24px"}}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center'}}>
                <div style={{ display: 'flex', alignItems: 'center' }}>
                    <Title level={3} style={{ margin: 0 }}>Detalles avanzados del contrato</Title>
                    <div style={{ marginLeft: "24px" }}>
                        {renderStatusTag(estatus)}
                    </div>
                </div>
                <Button type="text" icon={<ArrowLeftOutlined />} onClick={() => navigate('/allContratos')}>Volver</Button>
            </div>
            <Divider />
            <div>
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
                            <Form.Item label="Descripción" name="descripcion">
                                <TextArea rows={4} disabled={!isEditing} />
                            </Form.Item>
                        </Col>
                        <Col span={12} style={{ display: 'flex', alignItems: 'center', flexDirection: 'column', marginTop: '40px' }}>
                            {!isEditing ? (
                                <>
                                    <div style={{ display: 'flex', justifyContent: 'space-between', width: '100%', marginBottom: '12px' }}>
                                        <Button type="primary" onClick={() => setIsEditing(true)} style={{ width: '48%' }} disabled={estatus !== 1}>Actualizar</Button>
                                        <Button danger type="text" onClick={handleCancel} style={{ width: '48%' }}>Volver</Button>
                                    </div>
                                    <div style={{ display: 'flex', justifyContent: 'space-between', width: '100%', marginBottom: '12px' }} >
                                        <Button onClick={handleRestore} style={{ borderColor: 'orange', color: 'orange', width: '48%' }} disabled={estatus === 1}>Reactivar</Button>
                                        <Button onClick={handleFinalize} style={{ borderColor: 'orange', color: 'orange', width: '48%' }} disabled={estatus !== 1}>Finalizar</Button>
                                    </div>
                                </>
                            ) : (
                                <div style={{ display: 'flex', justifyContent: 'space-between', width: '100%', marginBottom: '12px' }}>
                                    <Button type="primary" onClick={handleSave} style={{ width: '48%' }}>Guardar</Button>
                                    <Button danger type="text" onClick={handleCancel} style={{ width: '48%' }}>Cancelar</Button>
                                </div>
                            )}
                        </Col>
                    </Row>
                </Form>
                
                <div style={{marginTop: "16px"}}>
                    {enlaceId && <EnlaceInfo enlaceId={enlaceId} />}
                </div>
                
                <Divider />
                
                <div style={{ textAlign: 'center' }}>
                    <Popconfirm title="¿Eliminar definitivamente?" onConfirm={handleDelete} okText="Sí" cancelText="No">
                        <Button danger icon={<DeleteOutlined />}>Eliminar Contrato</Button>
                    </Popconfirm>
                </div>
                
                <Divider />
                
                {/* --- IMPORTANTE: Si ContratoTable también falla, coméntalo como hicimos con EnlaceTable --- */}
                {/* <div style={{ marginTop: "24px" }}>
                    <ContratoTable contratoId={id} onRestore={handleRestore} />
                </div> */}
            </div>
            </div>
        </>
    );
};

export default ViewAllContrato;
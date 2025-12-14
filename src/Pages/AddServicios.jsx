import React, { useState, useEffect } from 'react';
import InputMask from 'react-input-mask';
import { Form, Input, Button, Row, Col, Select, DatePicker, message, Card, Upload, Divider, Typography } from 'antd';
import { UploadOutlined, CheckCircleOutlined, ClockCircleOutlined, ToolOutlined, SettingOutlined, ArrowLeftOutlined } from '@ant-design/icons';
import axios from 'axios';
import { useLocation, useNavigate } from "react-router-dom";
import Cookies from "js-cookie";
import { jwtDecode } from "jwt-decode";
import LoadingSpinner from "../components/LoadingSpinner";

const { TextArea } = Input;
const { Title } = Typography;

// --- Colores Institucionales ---
const PRIMARY_COLOR = '#009885'; // Verde Teal

// Componente para subir fotos
const PhotoUploader = ({ photoList, setPhotoList }) => {
    const [uploading, setUploading] = useState(false);

    const handleUpload = ({ file }) => {
        setUploading(true);
        const reader = new FileReader();
        reader.onload = (e) => {
            const newPhoto = {
                uid: Date.now().toString(),
                name: file.name,
                status: 'done',
                url: e.target.result,
                originFileObj: file
            };
            setPhotoList([...photoList, newPhoto]);
            setUploading(false);
        };
        reader.readAsDataURL(file);
        return false;
    };

    const handleRemove = (file) => {
        const newPhotoList = photoList.filter(photo => photo.uid !== file.uid);
        setPhotoList(newPhotoList);
    };

    return (
        <div>
            <Upload
                listType="picture-card"
                fileList={photoList}
                beforeUpload={handleUpload}
                onRemove={handleRemove}
                accept="image/*"
                multiple
            >
                {photoList.length >= 8 ? null : <Button icon={<UploadOutlined />} loading={uploading}>{uploading ? 'Subiendo...' : 'Agregar Foto'}</Button>}
            </Upload>
            <p style={{ color: '#888', fontSize: '12px', marginTop: '8px' }}>
                Máximo 8 fotos. Formatos: JPG, PNG, GIF
            </p>
        </div>
    );
};

// Componente de Tarjetas Selectoras (Mejorado visualmente)
const CustomCardSelector = ({ option, selectedValue, onChange, icon }) => {
    const id = option.id || option.idServicio || option.idServicios;
    const isSelected = selectedValue === id;

    const getColors = () => {
        if (option.nombre === 'Concluido') return { border: '#52c41a', background: '#f6ffed', text: '#52c41a' };
        if (option.nombre === 'En Seguimiento') return { border: '#fa8c16', background: '#fff7e6', text: '#fa8c16' };
        // Default (Azul/Verde institucional)
        return { border: PRIMARY_COLOR, background: '#e6fbf9', text: PRIMARY_COLOR };
    };
    const colors = getColors();

    const baseStyle = {
        width: '100%',
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        cursor: 'pointer',
        transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
        textAlign: 'center',
        padding: '16px',
        border: `2px solid ${isSelected ? colors.border : '#e8e8e8'}`,
        backgroundColor: isSelected ? colors.background : '#fff',
        borderRadius: '12px',
        boxShadow: isSelected ? '0 4px 12px rgba(0,0,0,0.1)' : 'none',
        transform: isSelected ? 'translateY(-2px)' : 'none'
    };
   
    if (id === undefined || id === null) return null;

    return (
        <Col key={id} xs={24} sm={12} md={8} lg={6} style={{ minHeight: '110px' }}>
            <div onClick={() => onChange(id)} style={baseStyle}>
                <div style={{ fontSize: '28px', color: isSelected ? colors.text : '#8c8c8c', marginBottom: '8px' }}>{icon}</div>
                <div style={{ fontWeight: isSelected ? '600' : '400', color: isSelected ? colors.text : '#595959' }}>{option.nombre}</div>
            </div>
        </Col>
    );
};

const AddServicios = () => {
    const location = useLocation();
    const { contratoId } = location.state || {};
    const [form] = Form.useForm();
    const navigate = useNavigate();
    const token = Cookies.get('token');
    const [loading, setLoading] = useState(true);
    const [photoList, setPhotoList] = useState([]);

    const [tipoActividadValue, setTipoActividadValue] = useState(null);
    const [tipoServicioValue, setTipoServicioValue] = useState(null);
    const [estadoServicioValue, setEstadoServicioValue] = useState(null);

    const [tipoActividadOptions, setTipoActividadOptions] = useState([]);
    const [tipoServicioOptions, setTipoServicioOptions] = useState([]);
    const [ubicacionOptions, setUbicacionOptions] = useState([]);
    const [tiposEnvioOptions, setTiposEnvioOptions] = useState([]);
    const [estadoServicioOptions, setEstadoServicioOptions] = useState([]);

    useEffect(() => {
        const fetchInitialData = async () => {
            if (!contratoId) {
                message.error("No se ha seleccionado un contrato.");
                navigate('/addServicioP1');
                return;
            }
            try {
                const [
                    tipoServicioRes, tipoActividadRes, ubicacionesRes,
                    tiposEnvioRes, estadoServicioRes, contratoRes
                ] = await Promise.all([
                    axios.get(`${process.env.REACT_APP_BACKEND_URI}servicios/tipos/servicio`, { headers: { Authorization: `Bearer ${token}` } }),
                    axios.get(`${process.env.REACT_APP_BACKEND_URI}servicios/tipos/actividad`, { headers: { Authorization: `Bearer ${token}` } }),
                    axios.get(`${process.env.REACT_APP_BACKEND_URI}servicios/catalogos/ubicaciones`, { headers: { Authorization: `Bearer ${token}` } }),
                    axios.get(`${process.env.REACT_APP_BACKEND_URI}servicios/catalogos/tipos-envio`, { headers: { Authorization: `Bearer ${token}` } }),
                    axios.get(`${process.env.REACT_APP_BACKEND_URI}servicios/tipos/estados-servicio`, { headers: { Authorization: `Bearer ${token}` } }),
                    axios.get(`${process.env.REACT_APP_BACKEND_URI}contratos/${contratoId}`, { headers: { Authorization: `Bearer ${token}` } })
                ]);
                
                const enlaceId = contratoRes.data.contrato.enlaceId;
                const enlaceRes = await axios.get(`${process.env.REACT_APP_BACKEND_URI}enlaces/completo/${enlaceId}`, { headers: { Authorization: `Bearer ${token}` } });
                const enlaceData = enlaceRes.data.enlace;

                setTipoServicioOptions(tipoServicioRes.data.tipos);
                setTipoActividadOptions(tipoActividadRes.data.tipos);
                setUbicacionOptions(ubicacionesRes.data.ubicaciones);
                setTiposEnvioOptions(tiposEnvioRes.data.tiposEnvio);
                setEstadoServicioOptions(estadoServicioRes.data.estados);

                form.setFieldsValue({
                    dependencia: enlaceData.dependencia,
                    direccion: enlaceData.direccion,
                    solicitante: `${enlaceData.nombre} ${enlaceData.apellidoP} ${enlaceData.apellidoM}`,
                    cargo: enlaceData.cargo,
                    receptor: jwtDecode(token).nombre || 'Usuario',
                    horaInicio: '09:00'
                });

            } catch (error) {
                console.error("Error al cargar datos iniciales:", error);
                message.error("No se pudieron cargar los datos.");
            } finally {
                setLoading(false);
            }
        };
        fetchInitialData();
    }, [contratoId, form, navigate, token]);

    const uploadPhotos = async () => {
        if (photoList.length === 0) return [];
        const formData = new FormData();
        photoList.forEach(photo => {
            if (photo.originFileObj) formData.append('fotos', photo.originFileObj);
        });
        try {
            const response = await axios.post(`${process.env.REACT_APP_BACKEND_URI}servicios/upload-photos`, formData, {
                headers: { 'Content-Type': 'multipart/form-data', Authorization: `Bearer ${token}` }
            });
            return response.data.filenames;
        } catch (error) {
            console.error('Error al subir fotos:', error);
            throw new Error('Error al subir las fotos');
        }
    };

    const onFinish = async (values) => {
        setLoading(true);
        try {
            if (!tipoActividadValue || !tipoServicioValue || !estadoServicioValue) {
                message.error('Por favor, completa todas las selecciones (Tipo de Actividad, Servicio y Estado).');
                setLoading(false);
                return;
            }

            const uploadedPhotos = await uploadPhotos();
            const decodedToken = jwtDecode(token);
            const createdBy = decodedToken.idUsuario;

            const dataToSend = {
                ...values,
                fechaInicio: values.fechaInicio.format('YYYY-MM-DD'),
                fechaTermino: values.fechaTermino.format('YYYY-MM-DD'),
                observaciones: values.observaciones || null,
                contratoId: contratoId,
                tipoActividadId: tipoActividadValue,
                tipoServicioId: tipoServicioValue,
                estadoServicioId: estadoServicioValue,
                direccionId: values.ubicacion,
                tipoEnvioId: values.envio,
                createdBy: createdBy,
                fotos: uploadedPhotos.length > 0 ? uploadedPhotos.join(',') : null,
            };

            await axios.post(`${process.env.REACT_APP_BACKEND_URI}servicios`, dataToSend, {
                headers: { Authorization: `Bearer ${token}` }
            });

            message.success('¡Servicio agregado exitosamente!');
            
            // --- CORRECCIÓN AQUÍ: Redirección a /servicios ---
            navigate('/servicios'); 
            // -------------------------------------------------

        } catch (error) {
            console.error("Error al agregar:", error);
            message.error('Hubo un error al agregar el servicio.');
        } finally {
            setLoading(false);
        }
    };

    const handleCancel = () => navigate('/addServicioP1');
    const getIconForServicio = (nombre) => (nombre === 'Instalación' ? <ToolOutlined /> : <SettingOutlined />);
    const getIconForEstado = (nombre) => (nombre === 'Concluido' ? <CheckCircleOutlined /> : <ClockCircleOutlined />);

    if (loading) return <LoadingSpinner />;

    return (
        <div style={{ padding: '40px', backgroundColor: '#f0f2f5', minHeight: '100vh' }}>
            
            <div style={{ maxWidth: '1200px', margin: '0 auto 20px', display: 'flex', alignItems: 'center' }}>
                <Button 
                    icon={<ArrowLeftOutlined />} 
                    onClick={handleCancel} 
                    style={{ marginRight: '15px', border: 'none', background: 'transparent', boxShadow: 'none' }}
                />
                <Title level={2} style={{ margin: 0, color: PRIMARY_COLOR }}>Nuevo Reporte de Servicio</Title>
            </div>

            <Card 
                bordered={false} 
                style={{ maxWidth: '1200px', margin: '0 auto', borderRadius: '12px', boxShadow: '0 4px 20px rgba(0,0,0,0.05)' }}
            >
                <Form form={form} layout="vertical" onFinish={onFinish} requiredMark="optional">
                    
                    <div style={{ marginBottom: '30px' }}>
                        <Title level={4} style={{ color: '#595959', borderBottom: '1px solid #f0f0f0', paddingBottom: '10px', marginBottom: '20px' }}>
                            📋 Información General
                        </Title>
                        
                        <Row gutter={24}>
                            <Col xs={24} md={12}><Form.Item name="dependencia" label="Dependencia"><Input size="large" readOnly style={{ backgroundColor: '#fafafa', color: '#595959' }} /></Form.Item></Col>
                            <Col xs={24} md={12}><Form.Item name="direccion" label="Dirección"><Input size="large" readOnly style={{ backgroundColor: '#fafafa', color: '#595959' }} /></Form.Item></Col>
                            
                            <Col xs={24} md={12}><Form.Item name="solicitante" label="Solicitante"><Input size="large" readOnly style={{ backgroundColor: '#fafafa', color: '#595959' }} /></Form.Item></Col>
                            <Col xs={24} md={12}><Form.Item name="cargo" label="Cargo"><Input size="large" readOnly style={{ backgroundColor: '#fafafa', color: '#595959' }} /></Form.Item></Col>
                            
                            <Col xs={24} md={6}><Form.Item name="fechaInicio" label="Fecha Inicio" rules={[{ required: true }]}><DatePicker size="large" style={{ width: '100%' }} /></Form.Item></Col>
                            <Col xs={24} md={6}><Form.Item name="horaInicio" label="Hora Inicio" rules={[{ required: true }]}><InputMask mask="99:99" maskChar={null}>{(inputProps) => <Input {...inputProps} size="large" placeholder="HH:MM" />}</InputMask></Form.Item></Col>
                            
                            <Col xs={24} md={6}><Form.Item name="fechaTermino" label="Fecha Término" rules={[{ required: true }]}><DatePicker size="large" style={{ width: '100%' }} /></Form.Item></Col>
                            <Col xs={24} md={6}><Form.Item name="horaTermino" label="Hora Término" rules={[{ required: true }]}><InputMask mask="99:99" maskChar={null}>{(inputProps) => <Input {...inputProps} size="large" placeholder="HH:MM" />}</InputMask></Form.Item></Col>
                            
                            <Col xs={24} md={12}><Form.Item name="envio" label="Método de Envío" rules={[{ required: true }]}><Select size="large" options={tiposEnvioOptions.map(e => ({ value: e.id, label: e.nombre }))} placeholder="Seleccionar..." /></Form.Item></Col>
                            <Col xs={24} md={12}><Form.Item name="ubicacion" label="Ubicación Física" rules={[{ required: true }]}><Select size="large" options={ubicacionOptions.map(u => ({ value: u.id, label: u.nombre }))} placeholder="Seleccionar..." showSearch optionFilterProp="label" /></Form.Item></Col>
                        </Row>
                    </div>

                    <div style={{ marginBottom: '30px' }}>
                        <Title level={4} style={{ color: '#595959', borderBottom: '1px solid #f0f0f0', paddingBottom: '10px', marginBottom: '20px' }}>
                            🔧 Diagnóstico y Solución
                        </Title>

                        <div style={{ marginBottom: '24px' }}>
                            <label style={{ display: 'block', marginBottom: '8px', color: '#262626' }}>Tipo de Actividad (Diagnóstico):</label>
                            <Row gutter={[16, 16]}>
                                {tipoActividadOptions.map(option => (
                                    <CustomCardSelector
                                        key={option.id}
                                        option={option}
                                        selectedValue={tipoActividadValue}
                                        onChange={setTipoActividadValue}
                                        icon="📋"
                                    />
                                ))}
                            </Row>
                        </div>

                        <Form.Item name="descripcionFalla" label="Descripción de la Falla" rules={[{ required: true }]}>
                            <TextArea rows={3} size="large" placeholder="Detalla el problema encontrado..." />
                        </Form.Item>

                        <div style={{ marginBottom: '24px' }}>
                            <label style={{ display: 'block', marginBottom: '8px', color: '#262626' }}>Tipo de Servicio Realizado:</label>
                            <Row gutter={[16, 16]}>
                                {tipoServicioOptions.map(option => (
                                    <CustomCardSelector
                                        key={option.id}
                                        option={option}
                                        selectedValue={tipoServicioValue}
                                        onChange={setTipoServicioValue}
                                        icon={getIconForServicio(option.nombre)}
                                    />
                                ))}
                            </Row>
                        </div>

                        <Form.Item name="descripcionActividad" label="Descripción de la Actividad" rules={[{ required: true }]}>
                            <TextArea rows={3} size="large" placeholder="Describe qué se hizo para solucionar el problema..." />
                        </Form.Item>

                        <div style={{ marginBottom: '24px' }}>
                            <label style={{ display: 'block', marginBottom: '8px', color: '#262626' }}>Estado Final del Servicio:</label>
                            <Row gutter={[16, 16]}>
                                {estadoServicioOptions.map(option => (
                                    <CustomCardSelector
                                        key={option.id}
                                        option={option}
                                        selectedValue={estadoServicioValue}
                                        onChange={setEstadoServicioValue}
                                        icon={getIconForEstado(option.nombre)}
                                    />
                                ))}
                            </Row>
                        </div>

                        <Form.Item name="observaciones" label="Observaciones (Opcional)">
                            <TextArea rows={2} size="large" placeholder="Comentarios adicionales..." />
                        </Form.Item>

                        <Form.Item label="Evidencia Fotográfica">
                            <div style={{ padding: '20px', border: '1px dashed #d9d9d9', borderRadius: '8px', background: '#fafafa' }}>
                                <PhotoUploader photoList={photoList} setPhotoList={setPhotoList} />
                            </div>
                        </Form.Item>
                    </div>

                    <Divider />

                    <Row gutter={16} align="middle">
                        <Col xs={24} md={12}>
                            <Form.Item name="receptor" label="Receptor del Servicio (Tú)">
                                <Input size="large" readOnly style={{ backgroundColor: '#f6ffed', borderColor: '#b7eb8f', color: '#389e0d', fontWeight: '500' }} prefix={<CheckCircleOutlined />} />
                            </Form.Item>
                        </Col>
                        <Col xs={24} md={12} style={{ display: 'flex', justifyContent: 'flex-end', gap: '12px' }}>
                            <Button size="large" onClick={handleCancel}>
                                Cancelar
                            </Button>
                            <Button 
                                type="primary" 
                                htmlType="submit" 
                                loading={loading} 
                                size="large" 
                                style={{ backgroundColor: PRIMARY_COLOR, borderColor: PRIMARY_COLOR, minWidth: '150px' }}
                            >
                                Guardar Reporte
                            </Button>
                        </Col>
                    </Row>

                </Form>
            </Card>
        </div>
    );
};

export default AddServicios;
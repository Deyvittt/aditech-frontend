import React, { useState, useEffect } from 'react';
import { 
    Form, Input, Button, Row, Col, Select, Typography, Divider, 
    message, Modal, Space, Tag, Table 
} from 'antd';
import { 
    ArrowLeftOutlined, EditOutlined, EyeOutlined 
} from '@ant-design/icons';
import { useNavigate, useParams } from 'react-router-dom';
import axios from 'axios';
import Cookies from 'js-cookie';
import LoadingSpinner from "../components/LoadingSpinner";
import EditContractDrawer from '../components/EditContractDrawer';

const { Title, Text } = Typography;
const { confirm } = Modal;

const ViewEnlace = () => {
    const { id } = useParams();
    const navigate = useNavigate();
    const [form] = Form.useForm();
    const token = Cookies.get('token'); 
    
    const [loading, setLoading] = useState(true);
    const [editable, setEditable] = useState(false);
    
    // Datos y Opciones
    const [enlaceData, setEnlaceData] = useState({ contratos: [] });
    const [dependenciaOptions, setDependenciaOptions] = useState([]);
    const [direccionOptions, setDireccionOptions] = useState([]);
    const [departamentoOptions, setDepartamentoOptions] = useState([]);
    const [cargoOptions, setCargoOptions] = useState([]);

    const [selectedContract, setSelectedContract] = useState(null);
    const [drawerVisible, setDrawerVisible] = useState(false);

    // --- CARGA DE DATOS ---
    useEffect(() => {
        const fetchData = async () => {
            setLoading(true);
            try {
                // 1. Cargar Catálogos Base
                const [depsRes, cargosRes] = await Promise.all([
                    axios.get(`${process.env.REACT_APP_BACKEND_URI}dependencias`, { headers: { Authorization: `Bearer ${token}` } }),
                    axios.get(`${process.env.REACT_APP_BACKEND_URI}cargos`, { headers: { Authorization: `Bearer ${token}` } })
                ]);

                const depsList = depsRes.data.dependencias || depsRes.data || [];
                setDependenciaOptions(depsList.map(d => ({ 
                    value: d.id || d.idDependencia, 
                    label: d.nombre || d.nombreDependencia 
                })));

                const cargosList = cargosRes.data.cargos || cargosRes.data || [];
                setCargoOptions(cargosList.map(c => ({ 
                    value: c.id || c.idCargo, 
                    label: c.nombre || c.nombreCargo 
                })));

                // 2. Cargar Enlace
                const enlaceRes = await axios.get(`${process.env.REACT_APP_BACKEND_URI}enlaces/completo/${id}`, { 
                    headers: { Authorization: `Bearer ${token}` } 
                });
                
                const enlace = enlaceRes.data.enlace;
                if (!enlace) throw new Error("No se encontraron datos");

                // IDs para selects
                const depId = enlace.dependenciaId || enlace.dependencia_id;
                const dirId = enlace.direccionId || enlace.direccion_id;
                const adscId = enlace.adscripcionId || enlace.adscripcion_id;
                const carId = enlace.cargoId || enlace.cargo_id;

                // 3. Cargar Listas Dependientes (Cascada)
                if (depId) {
                    try {
                        const res = await axios.get(`${process.env.REACT_APP_BACKEND_URI}direcciones/dependencias/${depId}`, { headers: { Authorization: `Bearer ${token}` } });
                        const dirsList = res.data.direcciones || [];
                        setDireccionOptions(dirsList.map(d => ({ 
                            value: d.id || d.idDireccion, 
                            label: d.nombre || d.nombreDireccion 
                        })));
                    } catch (e) { console.error(e); }
                }

                if (dirId) {
                    try {
                        const res = await axios.get(`${process.env.REACT_APP_BACKEND_URI}departamentos/direcciones/${dirId}`, { headers: { Authorization: `Bearer ${token}` } });
                        const deptosList = res.data.departamentos || [];
                        setDepartamentoOptions(deptosList.map(d => ({ 
                            value: d.id || d.idDepartamento, 
                            label: d.nombre || d.nombreDepartamento 
                        })));
                    } catch (e) { console.error(e); }
                }

                // 4. Establecer valores en el formulario
                setEnlaceData({
                    ...enlace,
                    dependencia: depId,
                    direccion: dirId,
                    adscripcion: adscId,
                    cargo: carId,
                    contratos: [] // Se llenará con la otra petición
                });

                // 5. Cargar Contratos
                fetchContractsData();

            } catch (error) {
                console.error("Error general:", error);
                message.error("Error al cargar la información.");
            } finally {
                setLoading(false);
            }
        };

        if (id && token) fetchData();
    }, [id, token]);

    // --- FUNCIONES AUXILIARES ---
    const fetchContractsData = async () => {
        try {
            const res = await axios.get(`${process.env.REACT_APP_BACKEND_URI}contratos/detallados/enlaces/${id}`, { headers: { Authorization: `Bearer ${token}` } });
            const contratos = res.data.contrato || [];
            
            const mapped = contratos.map(c => ({
                key: c.id,
                fechaContrato: c.fechaContrato ? c.fechaContrato.slice(0, 10) : 'N/A',
                tipoInstalacion: c.ubicacion,
                tipoContrato: c.tipoContrato,
                versionContrato: c.versionContrato,
                estatus: c.estatus === 1 ? 'Activo' : 'Inactivo',
                descripcion: c.descripcion,
            }));
            setEnlaceData(prev => ({ ...prev, contratos: mapped }));
        } catch (error) { /* Ignorar si no hay contratos */ }
    };

    // Manejadores de cambios en Selects (Cascada)
    const handleDependenciaChange = async (value) => {
        setEnlaceData(prev => ({ ...prev, dependencia: value, direccion: null, adscripcion: null }));
        try {
            const res = await axios.get(`${process.env.REACT_APP_BACKEND_URI}direcciones/dependencias/${value}`, { headers: { Authorization: `Bearer ${token}` } });
            setDireccionOptions((res.data.direcciones || []).map(d => ({ value: d.id || d.idDireccion, label: d.nombre || d.nombreDireccion })));
            setDepartamentoOptions([]);
        } catch (e) { console.error(e); }
    };

    const handleDireccionChange = async (value) => {
        setEnlaceData(prev => ({ ...prev, direccion: value, adscripcion: null }));
        try {
            const res = await axios.get(`${process.env.REACT_APP_BACKEND_URI}departamentos/direcciones/${value}`, { headers: { Authorization: `Bearer ${token}` } });
            setDepartamentoOptions((res.data.departamentos || []).map(d => ({ value: d.id || d.idDepartamento, label: d.nombre || d.nombreDepartamento })));
        } catch (e) { console.error(e); }
    };

    const handleSave = async () => {
        try {
            // Payload para actualizar
            const payload = {
                nombre: enlaceData.nombre,
                apellidoPaterno: enlaceData.apellidoP,
                apellidoMaterno: enlaceData.apellidoM,
                correo: enlaceData.correo,
                telefono: enlaceData.telefono,
                dependencia_id: enlaceData.dependencia,
                direccion_id: enlaceData.direccion,
                adscripcion_id: enlaceData.adscripcion,
                cargo_id: enlaceData.cargo,
            };

            await axios.patch(`${process.env.REACT_APP_BACKEND_URI}enlaces/${id}`, payload, { headers: { Authorization: `Bearer ${token}` } });
            message.success('Enlace actualizado');
            setEditable(false);
        } catch (e) { message.error('Error al guardar'); }
    };

    const expandedRowRender = (record) => <Text>{record.descripcion}</Text>;

    if (loading) return <LoadingSpinner />;

    return (
        <div style={{ padding: '24px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <Title level={3} style={{ margin: 0 }}>Detalles del Enlace</Title>
                <Button type="text" icon={<ArrowLeftOutlined />} onClick={() => navigate('/enlaces')}>Volver</Button>
            </div>
            <Divider />

            <Form layout="vertical">
                <Row gutter={24}>
                    <Col span={8}><Form.Item label="Nombre"><Input value={enlaceData.nombre} onChange={(e)=>setEnlaceData({...enlaceData, nombre: e.target.value})} disabled={!editable}/></Form.Item></Col>
                    <Col span={8}><Form.Item label="Apellido Paterno"><Input value={enlaceData.apellidoP} onChange={(e)=>setEnlaceData({...enlaceData, apellidoP: e.target.value})} disabled={!editable}/></Form.Item></Col>
                    <Col span={8}><Form.Item label="Apellido Materno"><Input value={enlaceData.apellidoM} onChange={(e)=>setEnlaceData({...enlaceData, apellidoM: e.target.value})} disabled={!editable}/></Form.Item></Col>
                </Row>
                <Row gutter={24}>
                    <Col span={12}><Form.Item label="Correo"><Input value={enlaceData.correo} onChange={(e)=>setEnlaceData({...enlaceData, correo: e.target.value})} disabled={!editable}/></Form.Item></Col>
                    <Col span={12}><Form.Item label="Teléfono"><Input value={enlaceData.telefono} onChange={(e)=>setEnlaceData({...enlaceData, telefono: e.target.value})} disabled={!editable}/></Form.Item></Col>
                </Row>
                <Row gutter={24}>
                    <Col span={12}>
                        <Form.Item label="Dependencia">
                            <Select value={enlaceData.dependencia} onChange={handleDependenciaChange} disabled={!editable} options={dependenciaOptions} showSearch optionFilterProp="label"/>
                        </Form.Item>
                    </Col>
                    <Col span={12}>
                        <Form.Item label="Dirección">
                            <Select value={enlaceData.direccion} onChange={handleDireccionChange} disabled={!editable} options={direccionOptions} showSearch optionFilterProp="label"/>
                        </Form.Item>
                    </Col>
                </Row>
                <Row gutter={24}>
                    <Col span={12}>
                        <Form.Item label="Adscripción">
                            <Select value={enlaceData.adscripcion} onChange={(v)=>setEnlaceData({...enlaceData, adscripcion: v})} disabled={!editable} options={departamentoOptions} showSearch optionFilterProp="label"/>
                        </Form.Item>
                    </Col>
                    <Col span={12}>
                        <Form.Item label="Cargo">
                            <Select value={enlaceData.cargo} onChange={(v)=>setEnlaceData({...enlaceData, cargo: v})} disabled={!editable} options={cargoOptions} showSearch optionFilterProp="label"/>
                        </Form.Item>
                    </Col>
                </Row>

                <div style={{ textAlign: 'right' }}>
                    {!editable ? (
                        <Button type="primary" icon={<EditOutlined />} onClick={() => setEditable(true)}>Editar Información</Button>
                    ) : (
                        <Space>
                            <Button onClick={() => setEditable(false)}>Cancelar</Button>
                            <Button type="primary" onClick={handleSave}>Guardar Cambios</Button>
                        </Space>
                    )}
                </div>
            </Form>

            <Divider />
            <Title level={4}>Contratos Asociados</Title>
            <Table 
                columns={[
                    { title: 'Fecha', dataIndex: 'fechaContrato' },
                    { title: 'Tipo', dataIndex: 'tipoContrato' },
                    { title: 'Instalación', dataIndex: 'tipoInstalacion' },
                    { title: 'Versión', dataIndex: 'versionContrato' },
                    { title: 'Estatus', dataIndex: 'estatus', render: v => <Tag color={v==='Activo'?'green':'red'}>{v}</Tag> },
                    { title: 'Acción', render: (_, r) => <Button icon={<EyeOutlined />} onClick={() => { setSelectedContract(r); setDrawerVisible(true); }}>Ver</Button> }
                ]}
                dataSource={enlaceData.contratos}
                rowKey="key"
                pagination={false}
                bordered
                expandedRowRender={expandedRowRender}
            />

            <EditContractDrawer 
                contrato={selectedContract}
                visible={drawerVisible}
                onClose={() => setDrawerVisible(false)}
                onSave={fetchContractsData}
                // En ViewEnlace normal a veces no se permite borrar contratos, pero si quieres lo agregamos
            />
        </div>
    );
};

export default ViewEnlace;
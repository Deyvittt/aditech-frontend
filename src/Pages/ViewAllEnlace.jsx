import React, { useState, useEffect } from 'react';
import {
    Input,
    Button,
    Form,
    Row,
    Col,
    Table,
    Tag,
    Space,
    Typography,
    message,
    Popconfirm,
    Divider,
    Select
} from 'antd';
import { useParams, useNavigate } from 'react-router-dom';
import {
    EditOutlined,
    DeleteOutlined,
    ArrowLeftOutlined,
    CheckCircleOutlined, CloseCircleOutlined, QuestionCircleOutlined
} from '@ant-design/icons';
import axios from 'axios';
import Cookies from 'js-cookie';
import EditContractDrawer from '../components/EditContractDrawer';
import LoadingSpinner from "../components/LoadingSpinner";
import { ExclamationCircleOutlined as WarningOutlined } from "@ant-design/icons/lib/icons";

const { Text, Title } = Typography;

const ViewAllEnlace = () => {
    const { id } = useParams();
    const navigate = useNavigate();
    const [loading, setLoading] = useState(true);
    const token = Cookies.get('token');

    const [editable, setEditable] = useState(false);
    const [enlaceData, setEnlaceData] = useState({
        nombre: '',
        apellidoPaterno: '',
        apellidoMaterno: '',
        correo: '',
        telefono: '',
        dependencia: null,
        direccion: null,
        adscripcion: null,
        cargo: null,
        contratos: [],
    });

    const [dependenciaOptions, setDependenciaOptions] = useState([]);
    const [direccionOptions, setDireccionOptions] = useState([]);
    const [departamentoOptions, setDepartamentoOptions] = useState([]);
    const [cargoOptions, setCargoOptions] = useState([]);

    const [selectedContract, setSelectedContract] = useState(null);
    const [drawerVisible, setDrawerVisible] = useState(false);
    const [estatus, setEstatus] = useState(null);

    // --- FUNCIÓN DE CARGA DE DATOS ---
    const fetchData = async () => {
        try {
            // URL CORRECTA: Sin la palabra "detallados"
            const urlReal = `${process.env.REACT_APP_BACKEND_URI}enlaces/completo/${id}`;
            console.log("🔥 CARGANDO URL REAL:", urlReal);

            const enlaceResponse = await axios.get(urlReal, {
                headers: { Authorization: `Bearer ${token}` }
            });

            // LOGICA ROBUSTA: Si viene en .enlace o directo
            const enlace = enlaceResponse.data.enlace || enlaceResponse.data;

            if (!enlace) throw new Error("No se encontraron datos en la respuesta");

            setEnlaceData({
                nombre: enlace.nombre,
                apellidoPaterno: enlace.apellidoP,
                apellidoMaterno: enlace.apellidoM,
                correo: enlace.correo,
                telefono: enlace.telefono,
                dependencia: enlace.dependenciaId || enlace.dependencia, // Maneja ambos casos
                direccion: enlace.direccionId || enlace.direccion,
                adscripcion: enlace.adscripcionId || enlace.adscripcion,
                cargo: enlace.cargoId || enlace.cargo,
                contratos: [],
            });

            setEstatus(enlace.estatus);
            // Cargar catalogos
            await loadDropdownOptions(enlace.dependenciaId, enlace.direccionId);
            setLoading(false);

        } catch (error) {
            console.error('Error fetch data:', error);
            // Si es 404 real del backend, avisamos
            if (error.response && error.response.status === 404) {
                message.error('No se encontró el enlace solicitado.');
            }
            setLoading(false);
        }
    };

    useEffect(() => {
        if(id && token){
            fetchData();
            fetchContracts();
        }
    }, [id, token]);

    const loadDropdownOptions = async (dependenciaId, direccionId) => {
        try {
            const [dependenciasRes, cargosRes] = await Promise.all([
                axios.get(`${process.env.REACT_APP_BACKEND_URI}dependencias`, { headers: { Authorization: `Bearer ${token}` } }),
                axios.get(`${process.env.REACT_APP_BACKEND_URI}cargos`, { headers: { Authorization: `Bearer ${token}` } }),
            ]);
            
            const deps = dependenciasRes.data.dependencias || [];
            const cargos = cargosRes.data.cargos || [];

            setDependenciaOptions(deps.map(d => ({ value: d.id || d.idDependencia, label: d.nombre || d.nombreDependencia })));
            setCargoOptions(cargos.map(c => ({ value: c.id || c.idCargo, label: c.nombre || c.nombreCargo })));

            if (dependenciaId) {
                const direccionesRes = await axios.get(`${process.env.REACT_APP_BACKEND_URI}direcciones/dependencias/${dependenciaId}`, { headers: { Authorization: `Bearer ${token}` } });
                const dirs = direccionesRes.data.direcciones || [];
                setDireccionOptions(dirs.map(d => ({ value: d.id || d.idDireccion, label: d.nombre || d.nombreDireccion })));

                if (direccionId) {
                    const deptosRes = await axios.get(`${process.env.REACT_APP_BACKEND_URI}departamentos/direcciones/${direccionId}`, { headers: { Authorization: `Bearer ${token}` } });
                    const deptos = deptosRes.data.departamentos || [];
                    setDepartamentoOptions(deptos.map(d => ({ value: d.id || d.idDepartamento, label: d.nombre || d.nombreDepartamento })));
                }
            }
        } catch (error) { console.error(error); }
    };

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
            if (!enlaceData.nombre || !enlaceData.apellidoPaterno) {
                message.warning('Campos obligatorios faltantes'); return;
            }
            const payload = {
                nombre: enlaceData.nombre,
                apellidoPaterno: enlaceData.apellidoPaterno,
                apellidoMaterno: enlaceData.apellidoMaterno,
                correo: enlaceData.correo,
                telefono: enlaceData.telefono,
                dependencia_id: enlaceData.dependencia,
                direccion_id: enlaceData.direccion,
                adscripcion_id: enlaceData.adscripcion,
                cargo_id: enlaceData.cargo,
            };

            await axios.patch(`${process.env.REACT_APP_BACKEND_URI}enlaces/${id}`, payload, { headers: { Authorization: `Bearer ${token}` } });
            message.success('Actualizado correctamente');
            setEditable(false);
        } catch (error) { message.error('Error al guardar'); }
    };

    const handleDelete = async () => {
        try {
            await axios.delete(`${process.env.REACT_APP_BACKEND_URI}enlaces/${id}`, {
                headers: { Authorization: `Bearer ${token}` },
                data: { estatus_id: 3 }
            });
            message.success('Enlace eliminado');
            navigate('/allEnlaces');
        } catch (error) { message.error('Error al eliminar'); }
    };

    const fetchContracts = async () => {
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
        } catch (error) { /* Ignorar 404 */ }
    };

    const handleSaveContract = async () => { await fetchContracts(); setDrawerVisible(false); };

    const reactivarEnlace = async () => {
        try {
            await axios.patch(`${process.env.REACT_APP_BACKEND_URI}enlaces/${id}`, { estatus: 1 }, { headers: { Authorization: `Bearer ${token}` } });
            message.success('Reactivado');
            setEstatus(1);
        } catch (e) { message.error('Error al reactivar'); }
    };

    const finalizarEnlace = async () => {
        try {
            await axios.patch(`${process.env.REACT_APP_BACKEND_URI}enlaces/${id}`, { estatus: 2 }, { headers: { Authorization: `Bearer ${token}` } });
            message.success('Finalizado');
            setEstatus(2);
        } catch (e) { message.error('Error al finalizar'); }
    };

    const handleDeleteContract = async (cid) => {
        try {
            await axios.delete(`${process.env.REACT_APP_BACKEND_URI}contratos/${cid}`, { headers: { Authorization: `Bearer ${token}` } });
            message.success('Contrato eliminado');
            fetchContracts();
            setDrawerVisible(false);
        } catch (e) { message.error('Error al eliminar contrato'); }
    };

    const renderStatusTag = (estatus) => {
        switch (Number(estatus)) {
            case 1: return <Tag color="green" icon={<CheckCircleOutlined />}> ACTIVO </Tag>;
            case 2: return <Tag color="orange" icon={<WarningOutlined />}> INACTIVO </Tag>;
            case 3: return <Tag color="red" icon={<CloseCircleOutlined />}> ELIMINADO </Tag>;
            default: return <Tag color="gray" icon={<QuestionCircleOutlined />}> DESCONOCIDO ({estatus}) </Tag>;
        }
    };

    if (loading) return <LoadingSpinner />;

    return (
        <div style={{padding: "24px"}}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div style={{ display: 'flex', alignItems: 'center' }}>
                    {/* --- TÍTULO MODIFICADO PARA VERIFICAR ACTUALIZACIÓN --- */}
                    <Title level={3} style={{ margin: 0 }}>Detalles DEL ENLACE (V2)</Title>
                    <div style={{ marginLeft: "24px" }}>{renderStatusTag(estatus)}</div>
                </div>
                <Button type="text" icon={<ArrowLeftOutlined />} onClick={() => navigate('/allEnlaces')}>Volver</Button>
            </div>
            <Divider />

            <Form layout="vertical">
                <Row gutter={24}>
                    <Col span={12}><Form.Item label="Nombre"><Input value={enlaceData.nombre} onChange={(e) => setEnlaceData({ ...enlaceData, nombre: e.target.value })} disabled={!editable} /></Form.Item></Col>
                    <Col span={12}><Form.Item label="Apellido Paterno"><Input value={enlaceData.apellidoPaterno} onChange={(e) => setEnlaceData({ ...enlaceData, apellidoPaterno: e.target.value })} disabled={!editable} /></Form.Item></Col>
                </Row>
                <Row gutter={24}>
                    <Col span={12}><Form.Item label="Apellido Materno"><Input value={enlaceData.apellidoMaterno} onChange={(e) => setEnlaceData({ ...enlaceData, apellidoMaterno: e.target.value })} disabled={!editable} /></Form.Item></Col>
                    <Col span={12}><Form.Item label="Correo Electrónico"><Input value={enlaceData.correo} onChange={(e) => setEnlaceData({ ...enlaceData, correo: e.target.value })} disabled={!editable} /></Form.Item></Col>
                </Row>
                <Row gutter={24}>
                    <Col span={12}><Form.Item label="Número de Teléfono"><Input value={enlaceData.telefono} onChange={(e) => setEnlaceData({ ...enlaceData, telefono: e.target.value })} disabled={!editable} /></Form.Item></Col>
                    <Col span={12}>
                        <Form.Item label="Dependencia">
                            <Select value={enlaceData.dependencia} onChange={handleDependenciaChange} disabled={!editable} options={dependenciaOptions} showSearch optionFilterProp="label"/>
                        </Form.Item>
                    </Col>
                </Row>
                <Row gutter={24}>
                    <Col span={12}>
                        <Form.Item label="Dirección">
                            <Select value={enlaceData.direccion} onChange={handleDireccionChange} disabled={!editable} options={direccionOptions} showSearch optionFilterProp="label"/>
                        </Form.Item>
                    </Col>
                    <Col span={12}>
                        <Form.Item label="Adscripción (Departamento)">
                            <Select value={enlaceData.adscripcion} onChange={(val) => setEnlaceData({...enlaceData, adscripcion: val})} disabled={!editable} options={departamentoOptions} showSearch optionFilterProp="label"/>
                        </Form.Item>
                    </Col>
                </Row>
                <Row gutter={24}>
                    <Col span={12}>
                        <Form.Item label="Cargo">
                            <Select value={enlaceData.cargo} onChange={(val) => setEnlaceData({...enlaceData, cargo: val})} disabled={!editable} options={cargoOptions} showSearch optionFilterProp="label"/>
                        </Form.Item>
                    </Col>
                    <Col span={12} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', paddingTop: '30px' }}>
                        {!editable ? (
                            <Button type="primary" onClick={() => setEditable(true)} style={{ flex: 1 }} disabled={estatus !== 1}>Habilitar Edición</Button>
                        ) : (
                            <>
                                <Button type="primary" onClick={handleSave} style={{ flex: 1, marginRight: 8 }}>Guardar</Button>
                                <Button danger type="text" onClick={() => setEditable(false)} style={{ flex: 1 }}>Cancelar</Button>
                            </>
                        )}
                    </Col>
                </Row>
            </Form>
            
            <Row gutter={24} style={{marginTop: '20px'}}>
                <Col span={12}></Col>
                <Col span={12} style={{ display: 'flex', gap: '10px' }}>
                    <Button style={{ backgroundColor: 'orange', color: 'white', flex: 1 }} disabled={estatus === 1} onClick={reactivarEnlace}>Reactivar</Button>
                    <Button style={{ backgroundColor: 'orange', color: 'white', flex: 1 }} disabled={estatus !== 1} onClick={finalizarEnlace}>Finalizar</Button>
                </Col>
            </Row>

            <Divider />
            <div style={{ textAlign: 'center' }}>
                <Popconfirm title="¿Eliminar definitivamente?" onConfirm={handleDelete} okText="Sí" cancelText="No">
                    <Button danger icon={<DeleteOutlined />}>Eliminar Enlace</Button>
                </Popconfirm>
            </div>
            <Divider />

            <h3>Contratos</h3>
            <Table 
                columns={[
                    { title: 'Fecha', dataIndex: 'fechaContrato' },
                    { title: 'Instalación', dataIndex: 'tipoInstalacion' },
                    { title: 'Tipo', dataIndex: 'tipoContrato' },
                    { title: 'Versión', dataIndex: 'versionContrato' },
                    { title: 'Estatus', dataIndex: 'estatus', render: val => <Tag color={val==='Activo'?'green':'red'}>{val}</Tag> },
                    { title: 'Acción', render: (_, r) => <Button icon={<EditOutlined/>} onClick={()=>{setSelectedContract(r); setDrawerVisible(true);}}>Editar</Button> }
                ]} 
                dataSource={enlaceData.contratos} 
                pagination={false} 
                rowKey="key" 
                bordered 
                expandedRowRender={(r) => <Text>{r.descripcion}</Text>} 
            />

            <EditContractDrawer
                contrato={selectedContract}
                visible={drawerVisible}
                onClose={() => setDrawerVisible(false)}
                onSave={handleSaveContract}
                onDelete={() => selectedContract && handleDeleteContract(selectedContract.key)}
            />
        </div>
    );
};

export default ViewAllEnlace;
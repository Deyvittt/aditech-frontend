import React, { useEffect, useState } from 'react';
import { Table, Button, Input, Tag, Space, Typography, Divider, TreeSelect, Select, message, Spin } from 'antd';
import { useNavigate } from 'react-router-dom';
import { SearchOutlined, EyeOutlined } from '@ant-design/icons';
import axios from 'axios';
import moment from 'moment';
import Cookies from "js-cookie";
import LoadingSpinner from "../components/LoadingSpinner";
import '../Styles/contrato.css'; 

const { Text, Title } = Typography;
const { SHOW_PARENT } = TreeSelect;
const { Option } = Select;

const Enlaces = () => {
    const navigate = useNavigate();
    const [expandedRowKeys, setExpandedRowKeys] = useState([]);
    const [originalData, setOriginalData] = useState([]);
    const [filteredData, setFilteredData] = useState([]);
    const [searchText, setSearchText] = useState('');
    const [selectedTreeValues, setSelectedTreeValues] = useState([]);
    const [treeData, setTreeData] = useState([]);
    const [tipoInstalacionOptions, setTipoInstalacionOptions] = useState([]);
    const [selectedTipoInstalacion, setSelectedTipoInstalacion] = useState(null);

    const [loading, setLoading] = useState(true);
    const token = Cookies.get('token'); 

    const fetchTipoContratos = async () => {
        try {
            const response = await axios.get(`${process.env.REACT_APP_BACKEND_URI}contratos/tipos-contrato`, {
                headers: { Authorization: `Bearer ${token}` }
            });
            const tipoContratos = response.data.tipoContrato;

            const treeDataPromises = tipoContratos.map(async (tipoContrato) => {
                if (["Servicios de Telefonia", "Servicios de Internet", "RIG"].includes(tipoContrato.nombre)) {
                    return {
                        title: tipoContrato.nombre,
                        value: tipoContrato.nombre,
                        key: `tipo-${tipoContrato.id}`,
                    };
                } else {
                    const versionesResponse = await axios.get(`${process.env.REACT_APP_BACKEND_URI}contratos/versiones/${tipoContrato.id}`, {
                        headers: { Authorization: `Bearer ${token}` }
                    });
                    const versiones = versionesResponse.data.versiones.map(version => ({
                        title: version.descripcion,
                        value: version.descripcion,
                        key: `version-${version.id}`,
                    }));

                    return {
                        title: tipoContrato.nombre,
                        value: tipoContrato.nombre,
                        key: `tipo-${tipoContrato.id}`,
                        children: versiones,
                    };
                }
            });
            const resolvedTreeData = await Promise.all(treeDataPromises);
            setTreeData(resolvedTreeData);
        } catch (error) {
            console.error('Error al obtener tipos de contrato:', error);
        }
    };

    const fetchTipoInstalacion = async () => {
        try {
            const response = await axios.get(`${process.env.REACT_APP_BACKEND_URI}contratos/tipos-instalacion`, {
                headers: { Authorization: `Bearer ${token}` }
            });
            setTipoInstalacionOptions(response.data.tipoInstalacion);
        } catch (error) {
            console.error('Error al obtener tipos de instalación:', error);
        }
    };

    const fetchData = async () => {
        try {
            const response = await axios.get(`${process.env.REACT_APP_BACKEND_URI}enlaces/detallados`, {
                headers: { Authorization: `Bearer ${token}` }
            });
            const enlacesData = response.data.enlaces;

            const contratosResponse = await axios.get(`${process.env.REACT_APP_BACKEND_URI}contratos/detallados`, {
                headers: { Authorization: `Bearer ${token}` }
            });
            const contratosData = contratosResponse.data.contratos;

            const enlacesMapped = enlacesData.map(enlace => ({
                key: enlace.id,
                nombre: `${enlace.nombre} ${enlace.apellidoP} ${enlace.apellidoM}`,
                correo: enlace.correo,
                telefono: enlace.telefono,
                dependencia: enlace.dependencia, 
                direccion: enlace.direccion,
                cargo: enlace.cargo,
                
                // --- CAMBIO 1: Guardamos el estatus del propio enlace ---
                estatusEnlace: enlace.estatus, 
                // --------------------------------------------------------

                contratos: contratosData.filter(contrato => contrato.enlaceId === enlace.id),
            }));

            setOriginalData(enlacesMapped);
            setFilteredData(enlacesMapped);
            setLoading(false);
        } catch (error) {
            if (error.response && error.response.status !== 404) {
                console.error('Error fetching data:', error);
            }
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchData();
        fetchTipoContratos();
        fetchTipoInstalacion();
    }, []);

    const handleExpand = (expanded, record) => {
        let newExpandedRowKeys = [...expandedRowKeys];
        if (expanded) {
            if (newExpandedRowKeys.length >= 2) newExpandedRowKeys.shift();
            newExpandedRowKeys.push(record.key);
        } else {
            newExpandedRowKeys = newExpandedRowKeys.filter(key => key !== record.key);
        }
        setExpandedRowKeys(newExpandedRowKeys);
    };

    const handleSearch = (e) => {
        const { value } = e.target;
        setSearchText(value);
        filterData(value, selectedTreeValues, selectedTipoInstalacion);
    };

    const handleTreeSelectChange = (value) => {
        setSelectedTreeValues(value);
        filterData(searchText, value, selectedTipoInstalacion);
    };

    const handleTipoInstalacionChange = (value) => {
        setSelectedTipoInstalacion(value);
        filterData(searchText, selectedTreeValues, value);
    };

    const filterData = (searchText, selectedTreeValues, selectedTipoInstalacion) => {
        let filtered = originalData;

        if (searchText) {
            filtered = filtered.filter((item) =>
                item.nombre.toLowerCase().includes(searchText.toLowerCase())
            );
        }

        if (selectedTreeValues.length > 0) {
            filtered = filtered.filter((item) =>
                selectedTreeValues.every(value =>
                    item.contratos.some(contrato =>
                        contrato.tipoContrato === value || contrato.versionContrato === value
                    )
                )
            );
        }

        if (selectedTipoInstalacion) {
            filtered = filtered.filter((item) =>
                item.contratos.some(contrato => contrato.ubicacion === selectedTipoInstalacion)
            );
        }

        setFilteredData(filtered);
    };

    const expandedRowRender = (record) => {
        const subTableColumns = [
            { title: 'Fecha de contrato', dataIndex: 'fechaContrato', key: 'fechaContrato', render: (text) => moment(text).format('YYYY-MM-DD'), align: 'center' },
            { title: 'Tipo de instalación', dataIndex: 'ubicacion', key: 'ubicacion', align: 'center' },
            { title: 'Tipo de contrato', dataIndex: 'tipoContrato', key: 'tipoContrato', align: 'center' },
            { title: 'Versión de contrato', dataIndex: 'versionContrato', key: 'versionContrato', align: 'center' },
            {
                title: 'Estatus',
                dataIndex: 'estatus',
                key: 'estatus',
                render: estatus => (
                    <Tag color={estatus === 1 ? 'green' : 'red'}>
                        {estatus === 1 ? 'ACTIVO' : 'INACTIVO'}
                    </Tag>
                ),
                align: 'center',
            },
        ];

        const limitedData = record.contratos.slice(0, 2);
        const hasMore = record.contratos.length > 2;

        return (
            <>
                <Table columns={subTableColumns} dataSource={limitedData} pagination={false} />
                {hasMore && (
                    <Text type="secondary" style={{ marginTop: '10px', display: 'block', textAlign: 'center' }}>
                        Hay más información disponible. Haz clic en "Ver" para ver la información completa.
                    </Text>
                )}
            </>
        );
    };

    const columns = [
        { title: 'Nombre', dataIndex: 'nombre', key: 'nombre', align: 'center' },
        { title: 'Correo Electrónico', dataIndex: 'correo', key: 'correo', align: 'center' },
        { title: 'Número de Teléfono', dataIndex: 'telefono', key: 'telefono', align: 'center' },
        { title: 'Dependencia', dataIndex: 'dependencia', key: 'dependencia', align: 'center' },
        { title: 'Dirección', dataIndex: 'direccion', key: 'direccion', align: 'center' },
        { title: 'Cargo', dataIndex: 'cargo', key: 'cargo', align: 'center' },
        {
            title: 'Acción',
            key: 'action',
            render: (text, record) => (
                <Space size="middle" align="center">
                    <Button type="link" icon={<EyeOutlined />} onClick={() => navigate(`/viewEnlace/${record.key}`)}>
                        Ver
                    </Button>
                </Space>
            ),
            align: 'center',
        },
    ];

    if (loading) return <LoadingSpinner />;

    return (
        <div>
            <Title level={2}>Enlaces</Title>
            <Divider style={{ marginTop: '20px' }} />
            <div style={{ display: 'flex', justifyContent: 'flex-end', alignItems: 'center', marginBottom: 16 }}>
                <TreeSelect
                    treeData={treeData}
                    value={selectedTreeValues}
                    onChange={handleTreeSelectChange}
                    treeCheckable={true}
                    showCheckedStrategy={SHOW_PARENT}
                    placeholder="Filtrar por tipo de contrato"
                    style={{ width: 300, marginRight: '10px' }}
                    allowClear
                />
                <Select
                    placeholder="Filtrar por tipo de instalación"
                    onChange={handleTipoInstalacionChange}
                    style={{ width: 200, marginRight: '10px' }}
                    allowClear
                >
                    {tipoInstalacionOptions.map(option => (
                        <Option key={option.id} value={option.nombre}>{option.nombre}</Option>
                    ))}
                </Select>
                <Input
                    placeholder="Buscar por nombre"
                    value={searchText}
                    onChange={handleSearch}
                    style={{ width: 300 }}
                    prefix={<SearchOutlined />}
                />
            </div>
            <Table
                columns={columns}
                expandable={{
                    expandedRowRender,
                    expandedRowKeys,
                    onExpand: handleExpand,
                }}
                dataSource={filteredData}
                rowKey="key"
                pagination={{ position: ['bottomRight'], pageSize: 10 }}
                bordered
                
                // --- CAMBIO 2: Lógica de color CORREGIDA ---
                rowClassName={(record) => {
                    // 1. Si NO tiene contratos (es nuevo), usamos su propio estatus
                    if (!record.contratos || record.contratos.length === 0) {
                        // Si estatusEnlace es 1 (Activo), va verde.
                        if (record.estatusEnlace === 1) return 'fila-activa';
                        return ''; // Si no, blanco
                    }

                    // 2. Si SÍ tiene contratos, usamos la lógica mixta
                    const tieneActivos = record.contratos.some(c => c.estatus === 1);
                    const tieneInactivos = record.contratos.some(c => c.estatus !== 1);

                    if (tieneActivos && tieneInactivos) return 'fila-mixta';
                    if (tieneActivos) return 'fila-activa';
                    if (tieneInactivos) return 'fila-inactiva';
                    
                    return '';
                }}
            />
        </div>
    );
};

export default Enlaces;
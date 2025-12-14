import React, { useEffect, useState } from 'react';
import { Table, Button, Typography, Divider, Input, message, Modal, Tag, Tooltip, Card } from 'antd';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import Cookies from "js-cookie";
import LoadingSpinner from "../components/LoadingSpinner";
import { 
    SearchOutlined, DownloadOutlined, DeleteOutlined, EyeOutlined, 
    ExclamationCircleOutlined, PlusOutlined 
} from "@ant-design/icons";
import '../Styles/servicios.css'; 

const { Title } = Typography;
const { confirm } = Modal;

const Servicios = () => {
    const [filteredData, setFilteredData] = useState([]);
    const [searchText, setSearchText] = useState('');
    const [loading, setLoading] = useState(true);
    const [originalData, setOriginalData] = useState([]);
    const [userRole, setUserRole] = useState(null);
    const token = Cookies.get('token');
    const navigate = useNavigate();

    useEffect(() => {
        const userData = localStorage.getItem('user');
        if (userData) {
            const user = JSON.parse(userData);
            setUserRole(user.rol);
        }

        axios.get(`${process.env.REACT_APP_BACKEND_URI}servicios/detallados`, { headers: { Authorization: `Bearer ${token}` }})
            .then(response => {
                const servicios = response.data.servicios || [];
                setOriginalData(servicios);
                setFilteredData(servicios);
            })
            .catch(error => {
                console.error('Error al obtener los servicios:', error);
            })
            .finally(() => setLoading(false));
    }, [token]);

    const handleSearch = (e) => {
        const { value } = e.target;
        setSearchText(value);
        const filtered = originalData.filter((item) =>
            item.nombreSolicitante.toLowerCase().includes(value.toLowerCase()) ||
            item.folio.toLowerCase().includes(value.toLowerCase())
        );
        setFilteredData(filtered);
    };

    const handleViewDetails = (id) => navigate(`/viewServicio/${id}`);

    // --- FUNCIÓN DE ELIMINAR CORREGIDA ---
    const handleDelete = (id) => {
        confirm({
            title: '¿Eliminar servicio?',
            icon: <ExclamationCircleOutlined />,
            content: 'Esta acción moverá el servicio a la papelera (Eliminado Lógico).',
            okText: 'Sí, Eliminar',
            okType: 'danger',
            cancelText: 'Cancelar',
            onOk: async () => {
                try {
                    // Llamada real a la API
                    await axios.delete(`${process.env.REACT_APP_BACKEND_URI}servicios/${id}`, {
                        headers: { Authorization: `Bearer ${token}` }
                    });
                    
                    message.success("Servicio eliminado correctamente");
                    
                    // Actualizamos la tabla filtrando el eliminado
                    const newData = originalData.filter(item => item.id !== id);
                    setOriginalData(newData);
                    setFilteredData(newData);

                } catch (error) {
                    console.error("Error al eliminar:", error);
                    message.error("No se pudo eliminar el servicio.");
                }
            },
        });
    };
    
    const handleDownloadPdf = async (servicioId, folio) => {
        try {
            message.loading({ content: 'Generando PDF...', key: 'pdf' });
            const response = await axios.get(
                `${process.env.REACT_APP_BACKEND_URI}servicios/reporte/${servicioId}`,
                { headers: { Authorization: `Bearer ${token}` }, responseType: 'blob' }
            );
            const url = window.URL.createObjectURL(new Blob([response.data], { type: 'application/pdf' }));
            const link = document.createElement('a');
            link.href = url;
            link.setAttribute('download', `reporte_servicio_${folio || servicioId}.pdf`);
            document.body.appendChild(link);
            link.click();
            link.remove();
            message.success({ content: 'PDF descargado', key: 'pdf' });
        } catch (error) {
            message.error({ content: 'Error al generar PDF', key: 'pdf' });
        }
    };

    const columns = [
        {
            title: 'Folio',
            dataIndex: 'folio',
            key: 'folio',
            width: 100,
            render: (text) => <span style={{ fontWeight: 'bold', color: '#555' }}>{text}</span>
        },
        {
            title: 'Solicitante',
            dataIndex: 'nombreSolicitante',
            key: 'nombreSolicitante',
            ellipsis: true,
        },
        {
            title: 'Dirección',
            dataIndex: 'direccion',
            key: 'direccion',
            ellipsis: true,
        },
        {
            title: 'Fecha',
            dataIndex: 'fechaInicio',
            key: 'fechaInicio',
            width: 110,
            render: (text) => new Date(text).toLocaleDateString('es-MX'),
        },
        {
            title: 'Estado',
            dataIndex: 'estadoServicio',
            key: 'estadoServicio',
            width: 140,
            align: 'center',
            render: (estado) => {
                let color = 'default';
                let text = estado || 'Desconocido';
                if (text === 'Concluido') color = 'success'; // Verde
                if (text === 'En Seguimiento') color = 'warning'; // Naranja
                if (text === 'Cancelado') color = 'error'; // Rojo
                
                return <Tag color={color} style={{ width: '100%', textAlign: 'center', fontSize: '13px', padding: '4px 0' }}>{text.toUpperCase()}</Tag>;
            }
        },
        {
            title: 'Receptor',
            dataIndex: 'nombreReceptor',
            key: 'nombreReceptor',
            ellipsis: true,
        },
        {
            title: 'Acciones',
            key: 'acciones',
            align: 'right',
            width: 150,
            render: (_, record) => (
                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px' }}>
                    <Tooltip title="Ver Detalles">
                        <Button 
                            shape="circle" 
                            icon={<EyeOutlined />} 
                            onClick={() => handleViewDetails(record.id)} 
                            style={{ color: '#1890ff', borderColor: '#1890ff' }}
                        />
                    </Tooltip>
                    
                    <Tooltip title="Descargar PDF">
                        <Button 
                            shape="circle" 
                            icon={<DownloadOutlined />} 
                            onClick={() => handleDownloadPdf(record.id, record.folio)} 
                            style={{ color: '#52c41a', borderColor: '#52c41a' }}
                        />
                    </Tooltip>

                    {userRole === 'Superusuario' && (
                        <Tooltip title="Eliminar">
                            <Button 
                                shape="circle" 
                                danger 
                                icon={<DeleteOutlined />} 
                                onClick={() => handleDelete(record.id)} 
                            />
                        </Tooltip>
                    )}
                </div>
            ),
        },
    ];

    if (loading) return <LoadingSpinner />;

    return (
        <div style={{ padding: '30px', backgroundColor: '#f0f2f5', minHeight: '100vh' }}>
            <Card bordered={false} style={{ borderRadius: '12px', boxShadow: '0 2px 10px rgba(0,0,0,0.05)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
                    <Title level={3} style={{ margin: 0, color: '#009885' }}>Listado de Servicios</Title>
                    <div style={{ display: 'flex', gap: '10px' }}>
                        <Input
                            placeholder="Buscar por nombre o folio..."
                            value={searchText}
                            onChange={handleSearch}
                            style={{ width: 280 }}
                            prefix={<SearchOutlined style={{ color: '#bfbfbf' }} />}
                            allowClear
                        />
                        {(userRole === 'Superusuario' || userRole === 'Normal') && (
                            <Button type="primary" icon={<PlusOutlined />} onClick={() => navigate('/addServicioP1')} style={{ backgroundColor: '#009885', borderColor: '#009885' }}>
                                Nuevo
                            </Button>
                        )}
                    </div>
                </div>
                
                <Table 
                    columns={columns} 
                    dataSource={filteredData} 
                    rowKey="id"
                    pagination={{ pageSize: 8, showSizeChanger: false }}
                    rowClassName="editable-row"
                />
            </Card>
        </div>
    );
};

export default Servicios;
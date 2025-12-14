import React, { useEffect, useState } from 'react';
import { Table, Button, Typography, Divider, Input, message, Tag } from 'antd';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import LoadingSpinner from "../components/LoadingSpinner";
import { SearchOutlined } from "@ant-design/icons";
import Cookies from "js-cookie";

const { Title } = Typography;

const AllServicios = () => {
    const [filteredData, setFilteredData] = useState([]);
    const [searchText, setSearchText] = useState('');
    const [loading, setLoading] = useState(true);
    const [originalData, setOriginalData] = useState([]);
    const navigate = useNavigate();
    const token = Cookies.get('token');

    useEffect(() => {
        axios.get(`${process.env.REACT_APP_BACKEND_URI}servicios/detallados`, {
            headers: { Authorization: `Bearer ${token}` }
        })
            .then(response => {
                const servicios = response.data.servicios || [];
                setOriginalData(servicios);
                setFilteredData(servicios);
            })
            .catch(error => {
                if (error.response && error.response.status !== 404) {
                    message.error('Hubo un error al obtener todos los servicios');
                    console.error('Error al obtener los servicios:', error);
                }
            })
            .finally(() => {
                setLoading(false);
            });
    }, [token]);

    const formatFecha = (fecha) => {
        if (!fecha) return 'N/A';
        const date = new Date(fecha);
        const day = String(date.getDate()).padStart(2, '0');
        const month = String(date.getMonth() + 1).padStart(2, '0');
        const year = date.getFullYear();
        return `${day}/${month}/${year}`;
    };

    const handleSearch = (e) => {
        const { value } = e.target;
        setSearchText(value);
        const filtered = originalData.filter((item) =>
            item.nombreSolicitante.toLowerCase().includes(value.toLowerCase()) ||
            item.folio.toLowerCase().includes(value.toLowerCase())
        );
        setFilteredData(filtered);
    };

    const handleViewDetails = (id) => {
        navigate(`/viewServicio/${id}`);
    };

    if (loading) {
        return <LoadingSpinner />;
    }

    const columns = [
        {
            title: 'Folio',
            dataIndex: 'folio',
            key: 'folio',
            align: 'center',
        },
        {
            title: 'Nombre del Solicitante',
            dataIndex: 'nombreSolicitante',
            key: 'nombreSolicitante',
            align: 'center',
        },
        {
            title: 'Fecha de Inicio',
            dataIndex: 'fechaInicio',
            key: 'fechaInicio',
            render: (text) => formatFecha(text),
            align: 'center',
        },
        {
            title: 'Estado del Servicio',
            dataIndex: 'estadoServicio',
            key: 'estadoServicio',
            align: 'center',
        },
        {
            title: 'Estatus',
            key: 'estatus',
            align: 'center',
            render: (_, record) => {
                let color = 'default';
                
                // Usamos el texto del estado (Ej: "Concluido", "En Seguimiento")
                // Si no viene, ponemos 'Desconocido'
                let text = record.estadoServicio || 'Desconocido';
                
                // Normalizamos a mayúsculas para evitar errores de tipeo
                const estadoUpper = text.toUpperCase();

                // Lógica de colores basada en el Estado del Servicio
                if (estadoUpper === 'CONCLUIDO' || estadoUpper === 'FINALIZADO') {
                    color = 'green';
                } else if (estadoUpper === 'EN SEGUIMIENTO' || estadoUpper === 'PENDIENTE') {
                    color = 'gold'; // Naranja/Dorado
                } else if (estadoUpper === 'CANCELADO' || estadoUpper === 'ELIMINADO') {
                    color = 'red';
                } else if (estadoUpper === 'ACTIVO') {
                    color = 'blue';
                } else {
                    color = 'default'; // Gris para desconocidos
                }
                
                return <Tag color={color}>{text.toUpperCase()}</Tag>;
            },
        },
        {
            title: 'Acciones',
            key: 'acciones',
            render: (text, record) => (
                <Button type="link" onClick={() => handleViewDetails(record.id)}>Ver Detalles</Button>
            ),
            align: 'center',
        },
    ];

    return (
        <div>
            <Title level={2}>Gestión de Todos los Servicios</Title>
            <Divider />
            <div style={{ display: 'flex', justifyContent: 'flex-end', alignItems: 'center', marginBottom: 16 }}>
                <Input
                    placeholder="Buscar por Folio o Solicitante"
                    value={searchText}
                    onChange={handleSearch}
                    style={{ width: 300 }}
                    prefix={<SearchOutlined />}
                />
            </div>
            <Table columns={columns} dataSource={filteredData} rowKey="id" />
        </div>
    );
};

export default AllServicios;
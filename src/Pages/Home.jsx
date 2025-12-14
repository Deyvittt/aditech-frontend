import React, { useState, useEffect } from 'react';
import { Card, Row, Col, Typography, message, Space, Divider } from 'antd';
import { ClockCircleOutlined, RollbackOutlined, CalendarOutlined, BarChartOutlined, PieChartOutlined } from '@ant-design/icons';
import axios from 'axios';
import Cookies from 'js-cookie';
import LoadingSpinner from "../components/LoadingSpinner";
// Importamos la librería de gráficas
import { BarChart, Bar, XAxis, YAxis, Tooltip, Legend, ResponsiveContainer, PieChart, Pie, Cell, CartesianGrid } from 'recharts';

const { Title, Text } = Typography;

// TU PALETA DE COLORES INSTITUCIONAL
const COLORS = ['#009885', '#C90166', '#AE192D', '#D3C2B4', '#010101'];

const Home = () => {
    // 1. Estado inicial coincidiendo con la estructura de tu Backend
    const [stats, setStats] = useState({
        tarjetas: { hoy: 0, ayer: 0, mes: 0, total: 0 },
        graficaEstatus: [],
        graficaPersonal: []
    });
    
    const [loading, setLoading] = useState(true);
    const token = Cookies.get('token');

    useEffect(() => {
        const fetchStats = async () => {
            setLoading(true);
            try {
                const response = await axios.get(`${process.env.REACT_APP_BACKEND_URI}servicios/estadisticas`, {
                    headers: { Authorization: `Bearer ${token}` }
                });
                
                if (response.data) {
                    setStats(response.data);
                    console.log("Estadísticas recibidas:", response.data);
                }
            } catch (error) {
                console.error("Error al obtener las estadísticas:", error);
                // Opcional: silenciar el error visual si es momentáneo
            } finally {
                setLoading(false);
            }
        };
        fetchStats();
    }, [token]);

    if (loading) {
        return <LoadingSpinner />;
    }

    return (
        <div className="home-container" style={{ padding: '30px', backgroundColor: '#f0f2f5', minHeight: '100vh' }}>
            <Title level={2} style={{ marginBottom: '25px', color: '#009885', fontWeight: 'bold' }}>
                Dashboard de Servicios
            </Title>
            
            {/* --- SECCIÓN 1: TARJETAS (KPIs) --- */}
            <Row gutter={[24, 24]} style={{ marginBottom: '30px' }}>
                
                {/* Tarjeta para HOY (Color Primario: Verde Teal) */}
                <Col xs={24} sm={12} md={8}>
                    <Card bordered={false} className="dashboard-card" hoverable style={{ borderTop: `4px solid ${COLORS[0]}` }}>
                        <Space align="center" size="large">
                            <div className="card-icon-wrapper" style={{ backgroundColor: '#e6fbf9', padding: '15px', borderRadius: '50%', color: COLORS[0] }}>
                                <ClockCircleOutlined style={{ fontSize: '24px' }} />
                            </div>
                            <div>
                                <Text type="secondary" className="card-title">Registrados Hoy</Text>
                                <Title level={2} className="stat-number" style={{ margin: 0, color: '#333' }}>
                                    {stats.tarjetas.hoy}
                                </Title>
                            </div>
                        </Space>
                    </Card>
                </Col>

                {/* Tarjeta para AYER (Color: Beige/Dorado) */}
                <Col xs={24} sm={12} md={8}>
                    <Card bordered={false} className="dashboard-card" hoverable style={{ borderTop: `4px solid ${COLORS[3]}` }}>
                        <Space align="center" size="large">
                            <div className="card-icon-wrapper" style={{ backgroundColor: '#fcf6f2', padding: '15px', borderRadius: '50%', color: '#b08d74' }}>
                                <RollbackOutlined style={{ fontSize: '24px' }} />
                            </div>
                            <div>
                                <Text type="secondary" className="card-title">Registrados Ayer</Text>
                                <Title level={2} className="stat-number" style={{ margin: 0, color: '#333' }}>
                                    {stats.tarjetas.ayer}
                                </Title>
                            </div>
                        </Space>
                    </Card>
                </Col>

                {/* Tarjeta para MES (Color: Magenta) */}
                <Col xs={24} sm={12} md={8}>
                    <Card bordered={false} className="dashboard-card" hoverable style={{ borderTop: `4px solid ${COLORS[1]}` }}>
                        <Space align="center" size="large">
                            <div className="card-icon-wrapper" style={{ backgroundColor: '#fcebf4', padding: '15px', borderRadius: '50%', color: COLORS[1] }}>
                                <CalendarOutlined style={{ fontSize: '24px' }} />
                            </div>
                            <div>
                                <Text type="secondary" className="card-title">Total del Mes</Text>
                                <Title level={2} className="stat-number" style={{ margin: 0, color: '#333' }}>
                                    {stats.tarjetas.mes}
                                </Title>
                            </div>
                        </Space>
                    </Card>
                </Col>
            </Row>

            <Divider />

            {/* --- SECCIÓN 2: GRÁFICAS --- */}
            <Row gutter={[24, 24]}>
                
                {/* GRÁFICA DE BARRAS: Productividad por Persona */}
                <Col xs={24} lg={14}>
                    <Card 
                        title={<span style={{color: '#009885'}}><BarChartOutlined /> Productividad por Personal</span>} 
                        bordered={false} 
                        style={{ height: '100%', boxShadow: '0 4px 12px rgba(0,0,0,0.05)', borderRadius: '8px' }}
                    >
                        <div style={{ height: 350, width: '100%' }}>
                            <ResponsiveContainer>
                                <BarChart
                                    data={stats.graficaPersonal}
                                    layout="vertical"
                                    margin={{ top: 5, right: 30, left: 40, bottom: 5 }}
                                >
                                    <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#e0e0e0" />
                                    <XAxis type="number" allowDecimals={false} />
                                    <YAxis 
                                        dataKey="name" 
                                        type="category" 
                                        width={120} 
                                        tick={{ fontSize: 11, fill: '#666' }}
                                    />
                                    <Tooltip 
                                        cursor={{ fill: 'transparent' }}
                                        contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 12px rgba(0,0,0,0.15)' }}
                                    />
                                    <Legend />
                                    <Bar 
                                        name="Servicios Realizados" 
                                        dataKey="servicios" 
                                        fill="#009885" // Color Verde Teal
                                        radius={[0, 4, 4, 0]} 
                                        barSize={25}
                                    />
                                </BarChart>
                            </ResponsiveContainer>
                        </div>
                    </Card>
                </Col>

                {/* GRÁFICA DE PASTEL: Estatus */}
                <Col xs={24} lg={10}>
                    <Card 
                        title={<span style={{color: '#009885'}}><PieChartOutlined /> Estatus de Servicios</span>} 
                        bordered={false}
                        style={{ height: '100%', boxShadow: '0 4px 12px rgba(0,0,0,0.05)', borderRadius: '8px' }}
                    >
                        <div style={{ height: 350, width: '100%' }}>
                            <ResponsiveContainer>
                                <PieChart>
                                    <Pie
                                        data={stats.graficaEstatus}
                                        cx="50%"
                                        cy="50%"
                                        innerRadius={70}
                                        outerRadius={100}
                                        paddingAngle={3}
                                        dataKey="value"
                                        label={({ name, percent }) => `${(percent * 100).toFixed(0)}%`}
                                    >
                                        {/* Mapeamos tu paleta de colores */}
                                        {stats.graficaEstatus.map((entry, index) => (
                                            <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                                        ))}
                                    </Pie>
                                    <Tooltip contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 12px rgba(0,0,0,0.15)' }} />
                                    <Legend verticalAlign="bottom" height={36} iconType="circle" />
                                </PieChart>
                            </ResponsiveContainer>
                        </div>
                    </Card>
                </Col>
            </Row>
        </div>
    );
};

export default Home;
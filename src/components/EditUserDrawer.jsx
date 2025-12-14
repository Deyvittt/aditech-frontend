import React, { useEffect, useState } from 'react';
import { Drawer, Form, Button, Col, Row, Input, Select, message } from 'antd';
import axios from 'axios';
import Cookies from 'js-cookie';

const { Option } = Select;

const EditUserDrawer = ({ visible, onClose, usuario, onSave }) => {
    const [form] = Form.useForm();
    const token = Cookies.get('token');

    // Estados de catálogos
    const [cargos, setCargos] = useState([]);
    const [dependencias, setDependencias] = useState([]);
    
    // Estos se llenan dinámicamente
    const [direcciones, setDirecciones] = useState([]);
    const [departamentos, setDepartamentos] = useState([]);
    
    const [loadingCatalogos, setLoadingCatalogos] = useState(false);

    // 1. CARGA INICIAL (Solo Cargos y Dependencias Raíz)
    useEffect(() => {
        const fetchIniciales = async () => {
            if (!visible) return;
            setLoadingCatalogos(true);
            try {
                const [resCargos, resDeps] = await Promise.all([
                    axios.get(`${process.env.REACT_APP_BACKEND_URI}cargos`, { headers: { Authorization: `Bearer ${token}` } }),
                    axios.get(`${process.env.REACT_APP_BACKEND_URI}dependencias`, { headers: { Authorization: `Bearer ${token}` } })
                ]);

                const listaCargos = resCargos.data.cargos || resCargos.data || [];
                setCargos(Array.isArray(listaCargos) ? listaCargos : []);

                const listaDeps = resDeps.data.dependencias || resDeps.data || [];
                setDependencias(Array.isArray(listaDeps) ? listaDeps : []);

            } catch (error) {
                console.error("Error catálogos:", error);
            } finally {
                setLoadingCatalogos(false);
            }
        };
        fetchIniciales();
    }, [visible, token]);

    // 2. FUNCIONES DE CARGA EN CASCADA (Igual que en Registrar)
    const getDirecciones = async (dependenciaId) => {
        try {
            const res = await axios.get(`${process.env.REACT_APP_BACKEND_URI}direcciones/dependencias/${dependenciaId}`, {
                headers: { Authorization: `Bearer ${token}` }
            });
            const lista = res.data.direcciones || res.data || [];
            setDirecciones(lista);
            return lista; // Retornamos para usarlo en la carga inicial
        } catch (error) { console.error(error); return []; }
    };

    const getDepartamentos = async (direccionId) => {
        try {
            const res = await axios.get(`${process.env.REACT_APP_BACKEND_URI}departamentos/direcciones/${direccionId}`, {
                headers: { Authorization: `Bearer ${token}` }
            });
            const lista = res.data.departamentos || res.data || [];
            setDepartamentos(lista);
            return lista;
        } catch (error) { console.error(error); return []; }
    };

    // 3. HANDLERS DE CAMBIO (Limpian los siguientes niveles)
    const handleDependenciaChange = async (val) => {
        form.setFieldsValue({ direccionId: null, departamentoId: null });
        setDirecciones([]);
        setDepartamentos([]);
        await getDirecciones(val);
    };

    const handleDireccionChange = async (val) => {
        form.setFieldsValue({ departamentoId: null });
        setDepartamentos([]);
        await getDepartamentos(val);
    };

    // 4. LLENAR FORMULARIO AL ABRIR (Y cargar las cascadas correspondientes)
    useEffect(() => {
        const cargarDatosUsuario = async () => {
            if (usuario && visible) {
                // IDs iniciales
                const depId = usuario.dependenciaId || usuario.dependencia; 
                // Nota: Si tu usuario no tiene 'dependenciaId' guardado, tendrás que seleccionarla manual.
                
                const dirId = usuario.direccionId || usuario.direccion; 
                // Lo mismo para dirección.

                // Intentamos cargar las cascadas si tenemos los IDs
                if (depId) {
                    await getDirecciones(depId);
                    if (dirId) {
                        await getDepartamentos(dirId);
                    }
                }

                // Llenamos el form
                form.setFieldsValue({
                    ...usuario,
                    cargoId: usuario.cargoId || usuario.cargoAdministrativo,
                    dependenciaId: depId,
                    direccionId: dirId,
                    departamentoId: usuario.departamentoId || usuario.departamento
                });
            }
        };
        cargarDatosUsuario();
    }, [usuario, visible, form]);

    const handleSave = () => {
        form.validateFields().then(values => {
            onSave({ 
                ...usuario, 
                ...values,
                // Mapeamos para el backend
                cargo: values.cargoId, 
                departamento: values.departamentoId
            });
            onClose();
        });
    };

    return (
        <Drawer
            title="Editar Usuario"
            width={450}
            onClose={onClose}
            visible={visible}
            bodyStyle={{ paddingBottom: 80 }}
            footer={
                <div style={{ textAlign: 'right' }}>
                    <Button onClick={onClose} style={{ marginRight: 8 }}>Cancelar</Button>
                    <Button onClick={handleSave} type="primary">Guardar Cambios</Button>
                </div>
            }
        >
            <Form layout="vertical" form={form}>
                
                <h4 style={{ color: '#1890ff', marginBottom: '10px' }}>Información Personal</h4>
                <Row gutter={16}>
                    <Col span={24}>
                        <Form.Item name="nombre" label="Nombre" rules={[{ required: true, message: 'Falta el nombre' }]}>
                            <Input />
                        </Form.Item>
                    </Col>
                    <Col span={12}>
                        <Form.Item name="apellidoP" label="Apellido Paterno" rules={[{ required: true, message: 'Falta el apellido' }]}>
                            <Input />
                        </Form.Item>
                    </Col>
                    <Col span={12}>
                        <Form.Item name="apellidoM" label="Apellido Materno" rules={[{ required: true, message: 'Falta el apellido' }]}>
                            <Input />
                        </Form.Item>
                    </Col>
                    <Col span={24}>
                        <Form.Item name="correo" label="Correo" rules={[{ required: true, type: 'email' }]}>
                            <Input />
                        </Form.Item>
                    </Col>
                    <Col span={24}>
                        <Form.Item name="telefono" label="Teléfono">
                            <Input />
                        </Form.Item>
                    </Col>
                </Row>

                <div style={{ margin: '15px 0', borderTop: '1px dashed #e8e8e8' }}></div>

                <h4 style={{ color: '#1890ff', marginBottom: '10px' }}>Ubicación y Puesto</h4>
                
                <Row gutter={16}>
                    {/* 1. DEPENDENCIA */}
                    <Col span={24}>
                        <Form.Item name="dependenciaId" label="Dependencia" rules={[{ required: true, message: 'Selecciona dependencia' }]}>
                            <Select 
                                placeholder="Selecciona..." 
                                loading={loadingCatalogos} 
                                onChange={handleDependenciaChange}
                                showSearch 
                                optionFilterProp="children"
                            >
                                {dependencias.map(d => (
                                    <Option key={d.id || d.idDependencia} value={d.id || d.idDependencia}>
                                        {d.nombre || d.nombreDependencia || d.nombreCorto}
                                    </Option>
                                ))}
                            </Select>
                        </Form.Item>
                    </Col>

                    {/* 2. DIRECCIÓN (¡NUEVO!) */}
                    <Col span={24}>
                        <Form.Item name="direccionId" label="Dirección" rules={[{ required: true, message: 'Selecciona dirección' }]}>
                            <Select 
                                placeholder="Selecciona..." 
                                loading={loadingCatalogos} 
                                onChange={handleDireccionChange}
                                disabled={!direcciones.length} // Se activa al elegir dependencia
                                showSearch 
                                optionFilterProp="children"
                            >
                                {direcciones.map(d => (
                                    <Option key={d.id || d.idDireccion} value={d.id || d.idDireccion}>
                                        {d.nombre || d.nombreDireccion}
                                    </Option>
                                ))}
                            </Select>
                        </Form.Item>
                    </Col>

                    {/* 3. DEPARTAMENTO */}
                    <Col span={24}>
                        <Form.Item name="departamentoId" label="Departamento" rules={[{ required: true, message: 'Selecciona departamento' }]}>
                            <Select 
                                placeholder="Selecciona..." 
                                loading={loadingCatalogos} 
                                disabled={!departamentos.length} // Se activa al elegir dirección
                                showSearch 
                                optionFilterProp="children"
                            >
                                {departamentos.map(d => (
                                    <Option key={d.id || d.idDepartamento} value={d.id || d.idDepartamento}>
                                        {d.nombre || d.nombreDependencia}
                                    </Option>
                                ))}
                            </Select>
                        </Form.Item>
                    </Col>

                    {/* 4. CARGO */}
                    <Col span={24}>
                        <Form.Item name="cargoId" label="Cargo" rules={[{ required: true, message: 'Selecciona cargo' }]}>
                            <Select placeholder="Selecciona..." loading={loadingCatalogos} showSearch optionFilterProp="children">
                                {cargos.map(c => (
                                    <Option key={c.id || c.idCargo} value={c.id || c.idCargo}>
                                        {c.nombre || c.nombreCargo}
                                    </Option>
                                ))}
                            </Select>
                        </Form.Item>
                    </Col>
                </Row>

                <div style={{ margin: '15px 0', borderTop: '1px dashed #e8e8e8' }}></div>

                <h4 style={{ color: '#1890ff', marginBottom: '10px' }}>Datos de Acceso</h4>
                <Row gutter={16}>
                    <Col span={24}>
                        <Form.Item name="nombreUsuario" label="Usuario de Acceso" rules={[{ required: true }]}>
                            <Input />
                        </Form.Item>
                    </Col>
                </Row>
                
            </Form>
        </Drawer>
    );
};

export default EditUserDrawer;

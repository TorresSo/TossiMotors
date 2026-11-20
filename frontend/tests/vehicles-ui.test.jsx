import React from 'react';
import { beforeEach, afterEach, expect, test, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import { AuthProvider, RequireAdmin } from '../src/auth/AuthContext.jsx';
import { AdminVehiclePage, AdminVehiclesPage } from '../src/pages/AdminVehiclesPage.jsx';
import VehicleForm from '../src/components/VehicleForm.jsx';
import { vehicleInput } from '../src/lib/vehicle-form.js';
import * as api from '../src/api/session.js';
const unit={id:77,categoryId:16,category:{id:16,name:'Ensayo',active:true},brand:'Marca',model:'Modelo',version:null,name:'Marca Modelo',year:2026,condition:'USED',price:'1.00',description:'Descripción de ensayo',fuelType:'Nafta',transmission:'Manual',mileage:0,active:true,available:true,images:[{id:21,imageUrl:'https://example.test/one.jpg'}],updatedAt:'2026-11-19T10:00:00Z'};
const categories=[{id:16,name:'Ensayo',active:true},{id:18,name:'Inactiva',active:false}];
beforeEach(()=>{sessionStorage.setItem('tossi.admin.session',JSON.stringify({token:'synthetic',role:'ADMIN',expiresAt:Date.now()+600000}));vi.spyOn(api,'request').mockImplementation(async(path,options)=>{if(path==='/admin/categories')return {data:categories};if(path.startsWith('/admin/vehicles?'))return {data:[unit],meta:{page:1,limit:12,total:1}};if(options.method==='DELETE')return {data:null};return {data:{...unit,...options.body,updatedAt:options.method?'2026-11-19T11:00:00Z':unit.updatedAt}};});});
afterEach(cleanup);
function mount(){render(<MemoryRouter initialEntries={['/admin/vehiculos/77']}><AuthProvider><Routes><Route element={<RequireAdmin/>}><Route path="/admin/vehiculos/:id" element={<AdminVehiclePage/>}/><Route path="/admin/vehiculos" element={<AdminVehiclesPage/>}/></Route></Routes></AuthProvider></MemoryRouter>);}
test('B4 valida decimal exacto, límites, enteros y URL HTTPS absoluta; omisión de images',()=>{
 const values={...unit,categoryId:'16',year:'2026',mileage:'0',version:'',images:'https://example.test/a.jpg\nhttps://example.test/b.jpg'};
 const result=vehicleInput(values,true);expect(result.errors).toEqual({});expect(result.body).not.toHaveProperty('name');expect(result.body.price).toBe('1.00');expect(result.body.images).toHaveLength(2);expect(vehicleInput(values,false).body).not.toHaveProperty('images');
 for(const price of ['1','1.1','1,00','-1.00','10000000000.00'])expect(vehicleInput({...values,price},true).errors.price).toBeTruthy();
 for(const images of ['', 'https:example.test/a','http://example.test/a','https://u:p@example.test/a',Array(51).fill('https://example.test/a').join('\n')])expect(vehicleInput({...values,images},true).errors.images).toBeTruthy();
 expect(vehicleInput({...values,brand:'x'.repeat(81),year:'0',mileage:'-1'},true).errors).toMatchObject({brand:expect.any(String),year:expect.any(String),mileage:expect.any(String)});
});
test('lee ADMIN; precio sin imágenes conserva galería; reemplazo conserva orden',async()=>{
 const user=userEvent.setup();mount();const price=await screen.findByLabelText('Precio');expect(api.request).toHaveBeenCalledWith('/admin/vehicles/77',expect.objectContaining({access:'bearer'}));
 await user.clear(price);await user.type(price,'12.34');await user.click(screen.getByRole('button',{name:'Guardar vehículo'}));await screen.findByText('Vehículo guardado.');
 const body=api.request.mock.calls.find(([,o])=>o.method==='PATCH')[1].body;expect(body.price).toBe('12.34');expect(body).not.toHaveProperty('images');expect(body).not.toHaveProperty('active');expect(body).not.toHaveProperty('name');
 await user.click(screen.getByLabelText('Reemplazar toda la galería'));fireEvent.change(screen.getByLabelText('URLs HTTPS (una por línea)'),{target:{value:'https://example.test/b.jpg\nhttps://example.test/a.jpg'}});await user.click(screen.getByRole('button',{name:'Guardar vehículo'}));expect(api.request).toHaveBeenLastCalledWith('/vehicles/77',expect.objectContaining({method:'PATCH',body:expect.objectContaining({images:[{imageUrl:'https://example.test/b.jpg'},{imageUrl:'https://example.test/a.jpg'}]})}));
});
test('controles llaman rutas distintas; borrar requiere confirmar nombre e ID',async()=>{
 const user=userEvent.setup();mount();await screen.findByLabelText('Publicación activa');await user.click(screen.getByLabelText('Disponible'));expect(api.request).toHaveBeenLastCalledWith('/vehicles/77/availability',expect.objectContaining({body:{available:false},method:'PATCH'}));
 await user.click(screen.getByLabelText('Publicación activa'));expect(api.request).toHaveBeenLastCalledWith('/vehicles/77/active',expect.objectContaining({body:{active:false},method:'PATCH'}));
 await user.click(screen.getByRole('button',{name:'Eliminar vehículo'}));expect(screen.getByRole('heading',{name:'Eliminar «Marca Modelo» (#77)'})).toBeTruthy();expect(api.request.mock.calls.some(([,o])=>o.method==='DELETE')).toBe(false);
 await user.click(screen.getByRole('button',{name:'Cancelar'}));await user.click(screen.getByRole('button',{name:'Eliminar vehículo'}));await user.click(screen.getByRole('button',{name:'Confirmar eliminación'}));await screen.findByRole('heading',{name:'Vehículos',exact:true});expect(api.request).toHaveBeenCalledWith('/vehicles/77',expect.objectContaining({method:'DELETE',expectedStatus:204}));
});
test('fallo conserva campos; no permite otra categoría inactiva y bloquea doble envío',async()=>{
 const user=userEvent.setup();let reject;const save=vi.fn(()=>new Promise((_,no)=>{reject=no;}));render(<VehicleForm vehicle={unit} categories={categories} onSave={save}/>);expect(screen.queryByRole('option',{name:'Inactiva'})).toBeNull();
 await user.clear(screen.getByLabelText('Precio'));await user.type(screen.getByLabelText('Precio'),'50.00');await user.dblClick(screen.getByRole('button',{name:'Guardar vehículo'}));expect(save).toHaveBeenCalledTimes(1);reject({message:'La categoría está inactiva.'});await screen.findByText('La categoría está inactiva.');expect(screen.getByLabelText('Precio').value).toBe('50.00');
});

test('alta envía B4 a E17 y abre el ID devuelto con lectura ADMIN',async()=>{
 const user=userEvent.setup();render(<MemoryRouter initialEntries={['/admin/vehiculos/nuevo']}><AuthProvider><Routes><Route path="/admin/vehiculos/nuevo" element={<AdminVehiclePage create/>}/><Route path="/admin/vehiculos/:id" element={<AdminVehiclePage/>}/></Routes></AuthProvider></MemoryRouter>);
 await screen.findByLabelText('Marca');
 for(const [label,value] of [['Marca','Marca'],['Modelo','Modelo'],['Año','2026'],['Precio','12.34'],['Combustible','Nafta'],['Transmisión','Manual'],['Descripción','Ensayo temporal'],['URLs HTTPS (una por línea)','https://example.test/a.jpg']]) await user.type(screen.getByLabelText(label),value);
 await user.selectOptions(screen.getByLabelText('Categoría'),'16');await user.click(screen.getByRole('button',{name:'Guardar vehículo'}));await screen.findByRole('heading',{name:'Marca Modelo · #77'});
 expect(api.request).toHaveBeenCalledWith('/vehicles',expect.objectContaining({method:'POST',expectedStatus:201,body:expect.objectContaining({categoryId:16,price:'12.34',images:[{imageUrl:'https://example.test/a.jpg'}]})}));
 expect(api.request).toHaveBeenCalledWith('/admin/vehicles/77',expect.objectContaining({access:'bearer'}));
});

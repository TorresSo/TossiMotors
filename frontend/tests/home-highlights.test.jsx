import React from 'react';
import { afterEach, expect, test, vi } from 'vitest';
import { render, screen, cleanup } from '@testing-library/react';
import { MemoryRouter, Routes, Route, Outlet } from 'react-router-dom';
import HomePage from '../src/pages/HomePage.jsx';
import { publicApi } from '../src/api/public.js';
afterEach(cleanup);
test('Inicio pide destacados disponibles ordenados por km y conserva ID y precio de API',async()=>{
 const spy=vi.spyOn(publicApi,'getVehicles').mockResolvedValue({data:[{id:83,name:'Auto destacado',category:{name:'Sedán'},images:[],condition:'USED',available:true,year:2024,fuelType:'Nafta',transmission:'Manual',mileage:12000,price:'18000000.00'}]});
 render(<MemoryRouter><Routes><Route element={<Outlet context={{business:{data:null}}}/>}><Route index element={<HomePage/>}/></Route></Routes></MemoryRouter>);
 expect(await screen.findByText('Auto destacado')).toBeTruthy();expect(screen.getByRole('heading',{name:'Destacados'})).toBeTruthy();
 expect(spy).toHaveBeenCalledWith('page=1&limit=3&condition=USED&available=true&sortBy=mileage&sortOrder=asc',expect.any(AbortSignal));
 expect(screen.getByText('12.000 km')).toBeTruthy();expect(screen.getByText('$ 18.000.000')).toBeTruthy();expect(screen.getByRole('link',{name:'Auto destacado'}).getAttribute('href')).toContain('/vehiculos/83');
});

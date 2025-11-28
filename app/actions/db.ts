'use server';

import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

export async function getCPUs(searchQuery?: string) {
  try {
    console.log('Fetching CPUs with query:', searchQuery);
    const cpus = await prisma.cpus.findMany({
      where: searchQuery ? {
        OR: [
          { model_name: { contains: searchQuery } },
          { manufacturers: { manufacturer_name: { contains: searchQuery } } },
        ],
      } : undefined,
      select: {
        cpu_id: true,
        model_name: true,
        price: true,
        core_count: true,
        core_clock: true,
        manufacturer_id: true,
        manufacturers: {
          select: {
            manufacturer_name: true,
          },
        },
        cpu_socket_compatibility: {
          select: {
            socket_id: true,
          },
        },
      },
      orderBy: {
        price: 'desc',
      },
      take: searchQuery ? 50 : 20, // Limit initial load to 20, searches to 50
    });
    console.log(`Fetched ${cpus.length} CPUs`);
    
    // Convert Decimal to number for client serialization
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    return cpus.map((cpu: any) => ({
      ...cpu,
      price: cpu.price ? Number(cpu.price) : null,
      core_clock: cpu.core_clock ? Number(cpu.core_clock) : null,
    }));
  } catch (error) {
    console.error('Error fetching CPUs:', error);
    return [];
  }
}

export async function getMotherboards(searchQuery?: string, cpuId?: number) {
  try {
    console.log('Fetching Motherboards with query:', searchQuery, 'and cpuId:', cpuId);
    
    // If a CPU is selected, get its compatible socket IDs
    let compatibleSocketIds: number[] | undefined;
    if (cpuId) {
      const cpuSockets = await prisma.cpu_socket_compatibility.findMany({
        where: { cpu_id: cpuId },
        select: { socket_id: true },
      });
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      compatibleSocketIds = cpuSockets.map((cs: any) => cs.socket_id);
      console.log('Compatible socket IDs for CPU', cpuId, ':', compatibleSocketIds);
    }

    const motherboards = await prisma.motherboard_names.findMany({
      where: {
        AND: [
          searchQuery ? { model_name: { contains: searchQuery } } : {},
          compatibleSocketIds && compatibleSocketIds.length > 0 ? {
            motherboard_sockets: {
              some: {
                socket_id: { in: compatibleSocketIds },
              },
            },
          } : {},
        ],
      },
      select: {
        motherboard_id: true,
        model_name: true,
        motherboard_prices: {
          select: {
            price: true,
          },
          take: 1,
        },
      },
      take: searchQuery ? 50 : 20,
    });
    
    console.log(`Fetched ${motherboards.length} Motherboards`);

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    return motherboards.map((mb: any) => ({
      id: mb.motherboard_id,
      name: mb.model_name,
      price: mb.motherboard_prices[0]?.price ? Number(mb.motherboard_prices[0].price) : 0,
    }));
  } catch (error) {
    console.error('Error fetching Motherboards:', error);
    return [];
  }
}

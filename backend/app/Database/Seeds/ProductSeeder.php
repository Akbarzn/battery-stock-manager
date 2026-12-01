<?php

namespace App\Database\Seeds;

use CodeIgniter\Database\Seeder;

/**
 * 10 produk baterai generik (demo).
 * Nama produk sengaja generik (jenis + spesifikasi), BUKAN merek
 * dagang milik perusahaan mana pun.
 *
 * Harga dalam Rupiah. Beberapa produk sengaja dibuat stoknya
 * menipis (stock <= min_stock) supaya halaman alert terisi.
 */
class ProductSeeder extends Seeder
{
    public function run()
    {
        $now = date('Y-m-d H:i:s');

        $products = [
            [
                'sku' => 'AKB-NS40-32', 'name' => 'Aki Basah NS40 12V 32Ah',
                'category' => 'Basah', 'voltage' => 12, 'capacity_ah' => 32,
                'price' => 485000, 'stock' => 24, 'min_stock' => 10,
            ],
            [
                'sku' => 'AKB-NS40Z-35', 'name' => 'Aki Basah NS40Z 12V 35Ah',
                'category' => 'Basah', 'voltage' => 12, 'capacity_ah' => 35,
                'price' => 520000, 'stock' => 18, 'min_stock' => 10,
            ],
            [
                'sku' => 'AKB-N50-50', 'name' => 'Aki Basah N50 12V 50Ah',
                'category' => 'Basah', 'voltage' => 12, 'capacity_ah' => 50,
                'price' => 685000, 'stock' => 12, 'min_stock' => 8,
            ],
            [
                'sku' => 'AKB-N70-65', 'name' => 'Aki Basah N70 12V 65Ah',
                'category' => 'Basah', 'voltage' => 12, 'capacity_ah' => 65,
                'price' => 845000, 'stock' => 8, 'min_stock' => 8, // menipis
            ],
            [
                'sku' => 'AKB-N100-100', 'name' => 'Aki Basah N100 12V 100Ah',
                'category' => 'Basah', 'voltage' => 12, 'capacity_ah' => 100,
                'price' => 1250000, 'stock' => 5, 'min_stock' => 5, // menipis
            ],
            [
                'sku' => 'AKB-K45-45', 'name' => 'Aki Kering 12V 45Ah',
                'category' => 'Kering', 'voltage' => 12, 'capacity_ah' => 45,
                'price' => 725000, 'stock' => 30, 'min_stock' => 10,
            ],
            [
                'sku' => 'AKB-K60-60', 'name' => 'Aki Kering 12V 60Ah',
                'category' => 'Kering', 'voltage' => 12, 'capacity_ah' => 60,
                'price' => 895000, 'stock' => 15, 'min_stock' => 10,
            ],
            [
                'sku' => 'AKB-K70-70', 'name' => 'Aki Kering 12V 70Ah',
                'category' => 'Kering', 'voltage' => 12, 'capacity_ah' => 70,
                'price' => 975000, 'stock' => 3, 'min_stock' => 10, // menipis
            ],
            [
                'sku' => 'AKB-H60-45', 'name' => 'Aki Hybrid NS60 12V 45Ah',
                'category' => 'Hybrid', 'voltage' => 12, 'capacity_ah' => 45,
                'price' => 640000, 'stock' => 20, 'min_stock' => 10,
            ],
            [
                'sku' => 'AKB-K35-35', 'name' => 'Aki Kering 12V 35Ah',
                'category' => 'Kering', 'voltage' => 12, 'capacity_ah' => 35,
                'price' => 595000, 'stock' => 9, 'min_stock' => 10, // menipis
            ],
        ];

        foreach ($products as $product) {
            $product['created_at'] = $now;
            $product['updated_at'] = $now;
            $this->db->table('products')->insert($product);
        }
    }
}

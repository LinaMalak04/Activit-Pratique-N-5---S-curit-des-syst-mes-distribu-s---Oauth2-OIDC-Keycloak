package ma.enset.inventoryservice;

import ma.enset.inventoryservice.entities.Product;
import ma.enset.inventoryservice.repositories.ProductRepository;
import org.springframework.boot.CommandLineRunner;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.context.annotation.Bean;

@SpringBootApplication
public class InventoryServiceApplication {

    public static void main(String[] args) {
        SpringApplication.run(InventoryServiceApplication.class, args);
    }

    @Bean
    CommandLineRunner initProducts(ProductRepository productRepository) {
        return args -> {
            productRepository.save(Product.builder().id("P01").name("Ordinateur portable").price(8500).quantity(12).build());
            productRepository.save(Product.builder().id("P02").name("Imprimante").price(1200).quantity(30).build());
            productRepository.save(Product.builder().id("P03").name("Smartphone").price(4300).quantity(25).build());
            productRepository.save(Product.builder().id("P04").name("Ecran 27 pouces").price(2100).quantity(8).build());
        };
    }
}

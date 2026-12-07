package ma.enset.orderservice.feign;

import ma.enset.orderservice.model.Product;
import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;

import java.util.List;

@FeignClient(name = "inventory-service", url = "${inventory.service.url}")
public interface InventoryRestClient {
    @GetMapping("/api/products")
    List<Product> allProducts();

    @GetMapping("/api/products/{id}")
    Product findProductById(@PathVariable String id);
}

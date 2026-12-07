package ma.enset.orderservice.web;

import ma.enset.orderservice.entities.Order;
import ma.enset.orderservice.entities.OrderState;
import ma.enset.orderservice.entities.ProductItem;
import ma.enset.orderservice.feign.InventoryRestClient;
import ma.enset.orderservice.model.Product;
import ma.enset.orderservice.repositories.OrderRepository;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDate;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api")
public class OrderRestController {
    private final OrderRepository orderRepository;
    private final InventoryRestClient inventoryRestClient;

    public OrderRestController(OrderRepository orderRepository, InventoryRestClient inventoryRestClient) {
        this.orderRepository = orderRepository;
        this.inventoryRestClient = inventoryRestClient;
    }

    /** Un ADMIN voit toutes les commandes, un USER seulement les siennes. */
    @GetMapping("/orders")
    @PreAuthorize("hasAuthority('USER')")
    public List<Order> orders(Authentication auth) {
        return isAdmin(auth) ? orderRepository.findAll() : orderRepository.findByCustomerId(auth.getName());
    }

    /** Detail d'une commande, enrichi avec les produits recuperes dans inventory-service. */
    @GetMapping("/orders/{id}")
    @PreAuthorize("hasAuthority('USER')")
    public Order order(@PathVariable Long id, Authentication auth) {
        Order order = orderRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Commande introuvable : " + id));
        if (!isAdmin(auth) && !order.getCustomerId().equals(auth.getName())) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Cette commande appartient a un autre client");
        }
        order.getProductItems().forEach(pi -> pi.setProduct(inventoryRestClient.findProductById(pi.getProductId())));
        return order;
    }

    public record OrderLine(String productId, int quantity) {}

    /** Passer une commande : le prix de chaque produit est lu dans inventory-service. */
    @PostMapping("/orders")
    @ResponseStatus(HttpStatus.CREATED)
    @PreAuthorize("hasAuthority('USER')")
    @Transactional
    public Order create(@RequestBody List<OrderLine> lines, Authentication auth) {
        Order order = Order.builder().customerId(auth.getName()).date(LocalDate.now()).state(OrderState.CREATED).build();
        for (OrderLine line : lines) {
            Product product = inventoryRestClient.findProductById(line.productId());
            ProductItem item = ProductItem.builder().productId(product.id()).price(product.price())
                    .quantity(line.quantity()).order(order).product(product).build();
            order.getProductItems().add(item);
        }
        return orderRepository.save(order);
    }

    /** Identite et roles extraits du JWT. */
    @GetMapping("/me")
    public Map<String, Object> me(Authentication auth) {
        return Map.of("username", auth.getName(), "authorities",
                auth.getAuthorities().stream().map(Object::toString).sorted().toList());
    }

    private static boolean isAdmin(Authentication auth) {
        return auth.getAuthorities().stream().anyMatch(a -> a.getAuthority().equals("ADMIN"));
    }
}

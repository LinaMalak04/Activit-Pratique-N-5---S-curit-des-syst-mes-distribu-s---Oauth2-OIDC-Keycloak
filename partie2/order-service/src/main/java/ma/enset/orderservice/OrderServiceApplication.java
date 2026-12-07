package ma.enset.orderservice;

import ma.enset.orderservice.entities.Order;
import ma.enset.orderservice.entities.OrderState;
import ma.enset.orderservice.entities.ProductItem;
import ma.enset.orderservice.repositories.OrderRepository;
import org.springframework.boot.CommandLineRunner;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.cloud.openfeign.EnableFeignClients;
import org.springframework.context.annotation.Bean;

import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;

@SpringBootApplication
@EnableFeignClients
public class OrderServiceApplication {

    public static void main(String[] args) {
        SpringApplication.run(OrderServiceApplication.class, args);
    }

    /** Quelques commandes de depart (les prix sont figes au moment de la commande). */
    @Bean
    CommandLineRunner initOrders(OrderRepository orderRepository) {
        return args -> {
            orderRepository.save(order("user1", LocalDate.now().minusDays(3), OrderState.DELIVERED,
                    item("P01", 8500, 1), item("P02", 1200, 2)));
            orderRepository.save(order("user1", LocalDate.now().minusDays(1), OrderState.PENDING,
                    item("P03", 4300, 1)));
            orderRepository.save(order("user2", LocalDate.now().minusDays(2), OrderState.CREATED,
                    item("P04", 2100, 2), item("P02", 1200, 1)));
            orderRepository.save(order("admin1", LocalDate.now(), OrderState.CREATED,
                    item("P03", 4300, 3)));
        };
    }

    private static Order order(String customer, LocalDate date, OrderState state, ProductItem... items) {
        Order order = Order.builder().customerId(customer).date(date).state(state).build();
        for (ProductItem item : items) item.setOrder(order);
        order.setProductItems(new ArrayList<>(List.of(items)));
        return order;
    }

    private static ProductItem item(String productId, double price, int quantity) {
        return ProductItem.builder().productId(productId).price(price).quantity(quantity).build();
    }
}

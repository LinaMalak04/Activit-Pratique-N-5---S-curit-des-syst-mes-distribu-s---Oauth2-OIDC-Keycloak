package ma.enset.orderservice.entities;

import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "orders")   // "order" est un mot reserve SQL
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class Order {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    private LocalDate date;
    @Enumerated(EnumType.STRING)
    private OrderState state;
    /** preferred_username de l'utilisateur Keycloak qui a passe la commande */
    private String customerId;
    @OneToMany(mappedBy = "order", cascade = CascadeType.ALL, fetch = FetchType.EAGER)
    @Builder.Default
    private List<ProductItem> productItems = new ArrayList<>();

    public double getTotal() {
        return productItems.stream().mapToDouble(ProductItem::getAmount).sum();
    }
}

package ma.enset.orderservice.model;

/** Vue d'un produit telle que renvoyee par inventory-service. */
public record Product(String id, String name, double price, int quantity) {
}

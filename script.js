document.addEventListener("DOMContentLoaded", () => {
    /**DOM helpers*/
    const url = 'https://dummyjson.com/products?limit=100';
    const cart_key = 'cartKey';
    const products_key = 'products';

    function $(selector) { return document.querySelector(selector); }
    function $$(selector) { return document.querySelectorAll(selector); }
    function _(tag) { return document.createElement(tag); }

    /** All the container views */
    const main = _('main');
    document.body.insertBefore(main, $('footer'));

    const homeView = _('section');
    homeView.id = 'home-view';
    homeView.classList.add('view');

    const browseView = _('section');
    browseView.id = 'browse-view';
    browseView.classList.add('view');

    const singleProductView = _('section');
    singleProductView.id = 'single-product-view';
    singleProductView.classList.add('view');

    const cartView = _('section');
    cartView.id = 'cart-view';
    cartView.classList.add('view');

    main.appendChild(homeView);
    main.appendChild(browseView);
    main.appendChild(singleProductView);
    main.appendChild(cartView);

    // About dialog & snackbar 
    const aboutButton = document.getElementById("about-button");
    const aboutDialog = document.getElementById("about-dialog");
    if (aboutButton && aboutDialog) {
        aboutButton.addEventListener("click", () => {
            aboutDialog.showModal();
        });
    }

    function snackBarHandler(message) {
        const bar = document.querySelector("#snackbar");
        if (!bar) return;
        bar.className = "show";
        bar.textContent = message;
        setTimeout(() => {
            bar.className = "";
        }, 4000);
    }

    // change the display value of the relevant markup container
    function showView(relevant) {
        const allViews = $$('.view');
        for (const view of allViews) {
            view.style.display = 'none';
        }
        relevant.style.display = 'block';
    }

    /** data storage for products */
    let allProducts = [];
    //try to retrieve data from local storage using products_key
    const receivedProducts = JSON.parse(localStorage.getItem(products_key));

    if (receivedProducts) { //found: use stored prodcuts
        allProducts = receivedProducts.products;
        viewHome(); //1st page visitor will land on
    } else { //not found: fetch from API, save, and display
        fetch(url)
            .then(resp => resp.json())
            .then(data => {
                localStorage.setItem(products_key, JSON.stringify(data));
                allProducts = data.products;
                viewHome();
            })
            .catch(err => console.error('Failed to fetch products: ', err));
    }

    /** cart state manager for a single item */
    function CartItem(id, title, price, thumbnail, quantity) {
        this.id = id;
        this.name = title;
        this.price = price;
        this.thumbnail = thumbnail;
        this.quantity = quantity;
    }
    // cart persistence
    const cartItems = JSON.parse(localStorage.getItem(cart_key)) || [];
    function saveCart() {
        localStorage.setItem(cart_key, JSON.stringify(cartItems));
    }

    /** Add item to cart. Check if the item already exists in cartItems. If it exists, increase the 
     * quantity of that item; if not, create new object and add to cart. Message will appear at the bottom
     * when item is added to cart.
    */
    function addToCart(e, customQuantity = 1) {
        const id = Number(e.target.dataset.id);
        const title = e.target.dataset.title;
        const price = parseFloat(e.target.dataset.price);
        const thumbnail = e.target.dataset.thumbnail;

        snackBarHandler(`${title} added to cart`);

        const findExistingItem = cartItems.find(item => item.id === id);
        if (findExistingItem) {
            findExistingItem.quantity += customQuantity;
        } else {
            const newItem = new CartItem(id, title, price, thumbnail, customQuantity);
            cartItems.push(newItem);
        }
        saveCart();
        updateCart();
    }

    // Clickable cart badge and total display at top of the page
    const cartCount = $('.cartCount') || _('button');
    if (!cartCount.parentNode) {
        cartCount.classList.add('cartCount');
        document.body.insertBefore(cartCount, document.body.firstChild);
        // "Node: insertBefore() Method." developer.mozilla.org. Accessed: Nov. 15, 2026. [Online]. Available: https://developer.mozilla.org/en-US/docs/Web/API/Node/insertBefore
    }
    cartCount.addEventListener('click', () => {
        viewShoppingCart();
    });

    /** Update cart total */
    function updateCart() {
        let totalNum = 0;
        let totalValue = 0;

        for (let item of cartItems) {
            totalNum += item.quantity;
            totalValue += item.price * item.quantity;
        }
        cartCount.textContent = `Cart ${totalNum}`;

        const totalP = $('.cart-total');
        if (totalP) {
            totalP.textContent = `Total (${totalNum} items): $${totalValue.toFixed(2)}`;
        }//must check since totalP ('cart-total') is created after viewShoppingCart()
    }
    updateCart();

    $('header nav').addEventListener('click', (event) => {
        const destination = event.target.dataset.view;
        if (destination === 'home-view') viewHome();
        if (destination === 'browser-view') {
            showView(browseView);
            viewProducts(allProducts);
        }
    });

    /** Home View */
    function viewHome() {
        homeView.innerHTML = ''; // remove current view
        showView(homeView);

        // hero banner
        const heroSection = _('section');
        heroSection.classList.add('hero');

        const heroContent = _('div');
        heroContent.classList.add('hero__content');

        const heroTitle = _('h1');
        heroTitle.classList.add('hero__title');
        heroTitle.textContent = 'Daily Supreme Staples.';
        heroContent.appendChild(heroTitle);

        const heroSubtitle = _('p');
        heroSubtitle.classList.add('hero__subtitle');
        heroSubtitle.textContent = 'Explore curated beauty, fragrances, home goods, and daily essentials at unbeatable prices.';
        heroContent.appendChild(heroSubtitle);

        const heroCta = _('button');
        heroCta.classList.add('hero__cta');
        heroCta.textContent = 'Shop All Products';
        heroCta.addEventListener('click', () => {
            showView(browseView);
            viewProducts(allProducts);
        });
        heroContent.appendChild(heroCta);
        heroSection.appendChild(heroContent);
        homeView.appendChild(heroSection);

        viewProducts(allProducts.slice(0, 20)); // show the 1st 20 items
    }

    /** Helper function that sorts a copy of productList without changing original array */
    function sortProducts(productList, sortStyle) {
        const sorted = [...productList]; //spread operator creates shallow copy. the references of the objects in productList are copied. primitive values are copied. 

        if (sortStyle === 'Name') {
            sorted.sort((a, b) => a.title.localeCompare(b.title));
        } else if (sortStyle === 'Price') {
            sorted.sort((a, b) => a.price - b.price);
        } else if (sortStyle === 'Category') {
            sorted.sort((a, b) => a.category.localeCompare(b.category));
        }
        //"Set - JavaScript." developer.mozilla.org. Accessed: Nov. 25, 2026. [Online]. Available: https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Set
        return sorted;
    }

    /** Browse View */
    function viewProducts(productList) {
        productList = productList || allProducts;
        // Check if Home View is currently active
        const isHome = homeView.style.display == 'block';
        const targetContainer = isHome ? homeView : browseView;//if truthy set to homeView, else falsy set to browseview

        // Helper to show just the product cards into a <ul>
        function displayGrid(items, listContainer) {
            listContainer.innerHTML = '';

            if (items.length == 0) {
                const emptyMsg = _('p');
                emptyMsg.classList.add('no-matches');
                emptyMsg.textContent = 'No matches';
                listContainer.appendChild(emptyMsg);
                return;
            }

            for (const product of items) {
                const card = _('li');
                card.classList.add('product-card');
                card.dataset.id = product.id;

                const image = _('img');
                image.classList.add('product-card__image');
                image.setAttribute('src', product.thumbnail);
                image.setAttribute('alt', product.title);
                card.appendChild(image);

                const body = _('div');
                body.classList.add('product-card__body');
                card.appendChild(body);

                const title = _('h3');
                title.classList.add('product-card__title');
                title.textContent = product.title;
                body.appendChild(title);

                const price = _('p');
                price.classList.add('product-card__price');
                price.textContent = `$${product.price.toFixed(2)}`;
                body.appendChild(price);

                const btn = _('button');
                btn.textContent = 'add cart';
                btn.dataset.id = product.id;
                btn.dataset.title = product.title;
                btn.dataset.price = product.price;
                btn.dataset.thumbnail = product.thumbnail;
                btn.addEventListener('click', (e) => addToCart(e, 1));
                body.appendChild(btn);

                listContainer.appendChild(card);
            }
        }

        if (isHome) {
            const homeGrid = _('ul');
            homeGrid.classList.add('product-list');
            homeGrid.addEventListener('click', (e) => {
                if (e.target.tagName == 'BUTTON')
                    return;
                const card = e.target.closest('.product-card');
                if (card)
                    loadSingleProduct(card.dataset.id);
            });
            targetContainer.appendChild(homeGrid);
            displayGrid(productList, homeGrid);
            return;
        }

        // browse view setup
        browseView.innerHTML = '';
        showView(browseView);

        const header = _('div');
        header.classList.add('browse-header');

        const heading = _('h1');
        heading.textContent = 'Browse';
        header.appendChild(heading);

        // dropdown
        const select = _('select');
        select.id = 'sortSelect';

        const option1 = _('option');
        option1.value = 'Name';
        option1.textContent = 'Product Name (A–Z)';

        const option2 = _('option');
        option2.value = 'Price';
        option2.textContent = 'Price (Low to High)';

        const option3 = _('option');
        option3.value = 'Category';
        option3.textContent = 'Category (A–Z)';

        select.appendChild(option1);
        select.appendChild(option2);
        select.appendChild(option3);
        header.appendChild(select);
        browseView.appendChild(header);

        // categories Filter Sidebar/Section
        const categoryAccord = _('aside');
        categoryAccord.id = 'filters';

        const filterTitle = _('h3');
        filterTitle.textContent = 'Categories';
        categoryAccord.appendChild(filterTitle);
        function filterSection(title) {
            const details = _('details');
            const summary = _('summary');
            summary.textContent = title;
            details.appendChild(summary);
            categoryAccord.appendChild(details);
            return details;
        }
        const nameFilter = _('input');
        nameFilter.type = 'text';
        nameFilter.id = 'name-filter';
        filterSection('Name').appendChild(nameFilter);
        const categoryFilterContainer = _('div');
        categoryFilterContainer.id = 'category-filter';
        filterSection('Category').appendChild(categoryFilterContainer);
        const ratingFilter = _('div');
        ratingFilter.id = 'rating-filter';
        filterSection('Rating').appendChild(ratingFilter);
        for (let rating = 5; rating >= 1; rating--) {
            const label = _('label');
            const checkbox = _('input');
            checkbox.type = 'checkbox';
            checkbox.value = rating;
            label.appendChild(checkbox);
            label.appendChild(document.createTextNode(' ★'.repeat(rating)));
            ratingFilter.appendChild(label);
        }
        const priceSection = filterSection('Price');
        const minPriceFilter = _('input');
        const maxPriceFilter = _('input');
        for (const [input, id, placeholder] of [[minPriceFilter, 'min-price', 'Min'], [maxPriceFilter, 'max-price', 'Max']]) {
            input.type = 'number';
            input.id = id;
            input.placeholder = placeholder;
            input.min = 0;
            priceSection.appendChild(input);
        }
        const clearFilters = _('button');
        clearFilters.id = 'clear-filters';
        clearFilters.textContent = 'Clear All';
        categoryAccord.appendChild(clearFilters);

        const categorySet = new Set(); //"Set - JavaScript." developer.mozilla.org. Accessed: Nov. 25, 2026. [Online]. Available: https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Set

        for (let p of allProducts) {
            categorySet.add(p.category);
        }
        const uniqueList = [...categorySet].sort();

        for (let u of uniqueList) {
            const label = _('label');
            label.classList.add('filter-option');

            const checkbox = _('input');
            checkbox.type = 'checkbox';
            checkbox.value = u;

            label.appendChild(checkbox);
            label.appendChild(document.createTextNode(` ${u}`));
            categoryFilterContainer.appendChild(label);
        }
        browseView.appendChild(categoryAccord);

        // Product Grid Container
        const container = _('ul');
        container.classList.add('product-list');
        browseView.appendChild(container);

        container.addEventListener('click', (e) => {
            if (e.target.tagName == 'BUTTON') {
                return;
            }
            const card = e.target.closest('.product-card');
            if (card) {
                loadSingleProduct(card.dataset.id);
            }
        });

        //Filter & Sort helper function, which preserves active filters and dropdown state
        function browseViewChange() {
            const checkedBoxes = categoryFilterContainer.querySelectorAll('input[type="checkbox"]:checked');
            const selectedCategories = [...checkedBoxes].map(cb => cb.value);
            //spread operator switches nodeList array to array to use map(), which is an array method
            //map will loop through every checkbox and return value
            //no categories selected will return all products, else filter
            //.filter will loop through allProductss and keep selected matches
            const searchName = nameFilter.value.toLowerCase();
            const minPrice = Number(minPriceFilter.value);
            const maxPrice = maxPriceFilter.value === '' ? Infinity : Number(maxPriceFilter.value);
            const selectedRatings = Array.from(ratingFilter.querySelectorAll('input:checked')).map(cb => Number(cb.value));
    const filteredList = allProducts.filter(product => {
        const matchesName = product.title.toLowerCase().includes(searchName);
        const matchesRating = selectedRatings.length === 0 || selectedRatings.includes(Math.round(product.rating));
        const matchesMinPrice = product.price >= minPrice;
        const matchesMaxPrice = product.price <= maxPrice;
        const matchesCategory = selectedCategories.length === 0 || selectedCategories.includes(product.category);

        return matchesName && matchesRating && matchesMinPrice && matchesMaxPrice && matchesCategory;
    });


            //"JavaScript Array map()". w3Schools.com. Accessed: Nov. 26, 2026. [Online]. Available: https://www.w3schools.com/jsref/jsref_map.asp
            const sortedList = sortProducts(filteredList, select.value);
            displayGrid(sortedList, container);
        }

        nameFilter.addEventListener('input', browseViewChange);
        minPriceFilter.addEventListener('input', browseViewChange);
        maxPriceFilter.addEventListener('input', browseViewChange);
        clearFilters.addEventListener('click', () => {
            nameFilter.value = minPriceFilter.value = maxPriceFilter.value = '';
            for (const checkbox of categoryAccord.querySelectorAll('input[type="checkbox"]')) checkbox.checked = false;
            browseViewChange();
        });
        select.addEventListener('change', browseViewChange);
        categoryAccord.addEventListener('change', browseViewChange);

        // Initial display sorted by ('Name' A–Z)
        browseViewChange();
    }

    /** Single Product View */
    function loadSingleProduct(id) {
        const singleUrl = `https://dummyjson.com/products/${id}`;
        fetch(singleUrl)
            .then(resp => resp.json())
            .then(product => {
                viewSingleProduct(product);
            })
            .catch(err => console.error('Failed to fetch products: ', err));
    }

    function viewSingleProduct(product) {
        singleProductView.innerHTML = ''; // Only clears singleProductView
        showView(singleProductView);

        // Breadcrumbs
        const nav = _('nav');
        nav.classList.add('breadcrumbs');

        const homeCrumb = _('a');
        homeCrumb.href = '#';
        homeCrumb.textContent = 'Home';
        homeCrumb.addEventListener('click', (e) => {
            e.preventDefault(); // Prevents the '#' from jumping the page, from lab10
            viewHome();
        });

        const browse = _('a');
        browse.href = '#';
        browse.textContent = product.category;
        browse.addEventListener('click', (e) => {
            e.preventDefault();
            showView(browseView);
            viewProducts(allProducts);
        });

        nav.appendChild(homeCrumb);
        nav.appendChild(document.createTextNode(' > '));
        nav.appendChild(browse);
        nav.appendChild(document.createTextNode(` > ${product.title}`));
        singleProductView.appendChild(nav);

        // Product Details
        const detailSection = _('section');
        detailSection.classList.add('product-detail');

        const img = _('img');
        img.src = product.images[0];
        img.alt = product.title;
        detailSection.appendChild(img);

        const title = _('h2');
        title.textContent = product.title;
        detailSection.appendChild(title);

        const price = _('p');
        price.textContent = `$${product.price}`;
        detailSection.appendChild(price);

        const sku = _('p');
        sku.textContent = `SKU: ${product.sku}`;
        detailSection.appendChild(sku);

        const rating = _('p');
        rating.textContent = "\u2605".repeat(Math.round(product.rating));
        detailSection.appendChild(rating);

        const stock = _('p');
        stock.textContent = product.stock > 0 ? "In Stock" : "Out of Stock";
        detailSection.appendChild(stock);

        const tagsContainer = _('div');
        tagsContainer.className = "product-tags";
        for (let tag of product.tags) {
            const tagElement = _('span');
            tagElement.textContent = tag;
            tagsContainer.appendChild(tagElement);
        }
        detailSection.appendChild(tagsContainer);

        const desc = _('p');
        desc.textContent = product.description;
        detailSection.appendChild(desc);

        const quantity = _('input');
        quantity.type = "number";
        quantity.value = 1;
        quantity.min = 1;
        quantity.required = true;
        quantity.max = product.stock;
        detailSection.appendChild(quantity);

        const addBtn = _('button');
        addBtn.textContent = 'Add to Cart';
        addBtn.disabled = product.stock <= 0;
        addBtn.dataset.id = product.id;
        addBtn.dataset.title = product.title;
        addBtn.dataset.price = product.price;
        addBtn.dataset.thumbnail = product.thumbnail;
        addBtn.addEventListener('click', (e) => {
            if (quantity.checkValidity() && product.stock > 0) addToCart(e, Number(quantity.value));
        });
        detailSection.appendChild(addBtn);

        singleProductView.appendChild(detailSection);

        // Accordion System (Specifications and Reviews)
        const accordion = _('div');
        accordion.classList.add('accordion');

        //Specs section
        const specsBtn = _('button');
        specsBtn.classList.add('accordion-header');
        specsBtn.textContent = 'Specifications';

        const specsPanel = _('div');
        specsPanel.classList.add('accordion-panel');
        specsPanel.style.display = 'none';
        specsBtn.dataset.target = 'specs-panel';
        specsPanel.id = 'specs-panel';

        const specsList = _('ul');
        const specsDetails = [
            `Brand: ${product.brand}`,
            `SKU: ${product.sku}`,
            `Weight: ${product.weight}g`,
            `Warranty: ${product.warrantyInformation}`,
            `Shipping: ${product.shippingInformation}`,
            `Return Policy: ${product.returnPolicy}`
        ];

        for (let spec of specsDetails) {
            const li = _('li');
            li.textContent = spec;
            specsList.appendChild(li);
        }
        specsPanel.appendChild(specsList);

        //Reviews Section
        const reviewsBtn = _('button');
        reviewsBtn.classList.add('accordion-header');
        reviewsBtn.textContent = `Reviews (${product.reviews.length})`;

        const reviewsPanel = _('div');
        reviewsPanel.classList.add('accordion-panel');
        reviewsPanel.style.display = 'none';
        reviewsBtn.dataset.target = 'reviews-panel';
        reviewsPanel.id = 'reviews-panel';

        for (let review of product.reviews) {
            const reviewDiv = _('div');
            reviewDiv.classList.add('review-item');

            const reviewer = _('p');
            reviewer.textContent = `${review.reviewerName} — ${"\u2605".repeat(review.rating)} (${new Date(review.date).toLocaleDateString()})`;

            const comment = _('p');
            comment.textContent = review.comment;

            reviewDiv.appendChild(reviewer);
            reviewDiv.appendChild(comment);
            reviewsPanel.appendChild(reviewDiv);
        }

        accordion.appendChild(specsBtn);
        accordion.appendChild(specsPanel);
        accordion.appendChild(reviewsBtn);
        accordion.appendChild(reviewsPanel);

        accordion.addEventListener('click', (e) => {
            if (!e.target.classList.contains('accordion-header')) return;

            const targetId = e.target.dataset.target;
            const clickedPanel = document.getElementById(targetId);
            const isOpen = clickedPanel.style.display == 'none';

            const allPanels = accordion.querySelectorAll('.accordion-panel');
            for (let panel of allPanels) {
                panel.style.display = 'none';
            }

            if (isOpen) {
                clickedPanel.style.display = 'block';
            }
        });

        singleProductView.appendChild(accordion);
    }

    /** Shopping Cart View */
    function viewShoppingCart() {
        cartView.innerHTML = ''; // Only clears cartView
        showView(cartView);

        const cartDiv = _('div');
        cartDiv.classList.add('cartContainer');
        cartView.appendChild(cartDiv);

        const shopCartHeader = _('h2');
        shopCartHeader.textContent = 'Shopping Cart';
        cartDiv.appendChild(shopCartHeader);

        if (cartItems.length == 0) {
            const emptyMsg = _('p');
            emptyMsg.textContent = 'Your shopping cart is empty.';
            cartDiv.appendChild(emptyMsg);
        } else {
            const cartTable = _('table');
            cartTable.classList.add('cart-table');

            const headerRow = _('tr');
            const th1 = _('th');
            th1.textContent = 'Items';
            const th2 = _('th');
            th2.textContent = 'Price';
            const th3 = _('th');
            th3.textContent = 'Quantity';
            const th4 = _('th');
            th4.textContent = 'Subtotal';

            headerRow.appendChild(th1);
            headerRow.appendChild(th2);
            headerRow.appendChild(th3);
            headerRow.appendChild(th4);

            cartTable.appendChild(headerRow);
            cartDiv.appendChild(cartTable);

            // Build a table row for each item in cartItems
            for (let item of cartItems) {
                const subtotal = item.price * item.quantity;

                const row = _('tr');
                row.classList.add('cart-row');
                row.dataset.id = item.id;

                const itemCell = _('td'); //contains the delete button, thumbnail, and prodtitle
                const delBtn = _('button');
                delBtn.textContent = '-';
                delBtn.dataset.id = item.id;
                itemCell.appendChild(delBtn);

                const img = _('img');
                img.src = item.thumbnail;
                img.alt = item.name;
                itemCell.appendChild(img);

                const titleSpan = _('span');
                titleSpan.textContent = item.name;
                itemCell.appendChild(titleSpan);

                const priceCell = _('td');
                priceCell.textContent = `$${item.price.toFixed(2)}`;

                const qtyCell = _('td');
                qtyCell.textContent = item.quantity;

                const subtotalCell = _('td');
                subtotalCell.textContent = `$${subtotal.toFixed(2)}`;

                delBtn.addEventListener('click', function (e) {
                    const targetId = Number(e.currentTarget.dataset.id); //from lab9 TYK
                    const targetRow = e.currentTarget.closest('tr');
                    if (Number(targetRow.dataset.id) === targetId) {
                        for (let i = 0; i < cartItems.length; i++) {
                            if (cartItems[i].id === targetId) {
                                cartItems.splice(i, 1);
                                break;
                            }
                        }
                        saveCart();
                        viewShoppingCart();
                    }
                });

                row.appendChild(itemCell);
                row.appendChild(priceCell);
                row.appendChild(qtyCell);
                row.appendChild(subtotalCell);
                cartTable.appendChild(row);
            }
        }

        const totalP = _('p');
        totalP.classList.add('cart-total');
        cartDiv.appendChild(totalP);

        updateCart();
        const shippingOptions = _('section');
        shippingOptions.id = 'shipping-options';
        cartDiv.appendChild(shippingOptions);
        const heading = _('h3');
        heading.textContent = 'Shipping';
        shippingOptions.appendChild(heading);
        function dropdown(id, title, options) {
            const label = _('label');
            label.htmlFor = id;
            label.textContent = title;
            const select = _('select');
            select.id = id;
            for (const [value, text] of options) {
                const option = _('option');
                option.value = value;
                option.textContent = text;
                select.appendChild(option);
            }
            shippingOptions.appendChild(label);
            shippingOptions.appendChild(select);
            select.disabled = cartItems.length === 0;
            select.addEventListener('change', calculateCart);
        }
        dropdown('shipping', 'Shipping method:', [['standard','Standard'],['express','Express'],['priority','Priority']]);
        dropdown('destination', 'Destination:', [['canada','Canada'],['usa','United States'],['international','International']]);
        const summary = _('section');
        summary.id = 'cart-summary';
        cartDiv.appendChild(summary);
        for (const [id, title] of [['merchandise','Merchandise'],['shipping-cost','Shipping'],['tax-cost','Tax'],['total','Total']]) {
            const line = _('p');
            line.textContent = title + ': ';
            const amount = _('span');
            amount.id = id;
            line.appendChild(amount);
            summary.appendChild(line);
        }
        const btnCheckout = _('button');
        btnCheckout.id = 'checkout';
        btnCheckout.textContent = 'Checkout';
        summary.appendChild(btnCheckout);
        btnCheckout.addEventListener('click', () => {
            snackBarHandler('Checkout complete');
            cartItems.length = 0;
            saveCart();
            updateCart();
            viewHome();
        });
        function calculateCart() {
            let merchandiseTotal = 0;
            for (const item of cartItems) merchandiseTotal += item.price * item.quantity;
    let merchandise = document.getElementById("merchandise");
    merchandise.textContent = "$" + merchandiseTotal.toFixed(2);

    let shipping = document.getElementById("shipping");
    let destination = document.getElementById("destination");
    let shippingCost = 0;
    let checkOut = document.getElementById("checkout");
    checkOut.disabled = cartItems.length === 0;

    if (cartItems.length === 0) {
        shippingCost = 0;


    } else if (merchandiseTotal > 500) {
        shippingCost = 0;
    } else if (shipping.value === "standard") {
        if (destination.value === "canada") {
            shippingCost = 10;
        } else if (destination.value === "usa") {
            shippingCost = 15;
        } else {
            shippingCost = 20;
        }
    } else if (shipping.value === "express") {
        if (destination.value === "international") {
            shippingCost = 30;
        } else {
            shippingCost = 25;
        }
    } else if (shipping.value === "priority") {
        if (destination.value === "canada") {
            shippingCost = 35;
        } else {
            shippingCost = 50;
        }


    }


    let ship = document.getElementById("shipping-cost");
    ship.textContent = "$" + shippingCost.toFixed(2);

    let tax = 0;

    if (destination.value === "canada") {

        tax = merchandiseTotal * 0.05;
    } else {
        tax = 0;
    }

    let taxCost = document.getElementById("tax-cost");
    taxCost.textContent = "$" + tax.toFixed(2);


    let finalTotal = tax + shippingCost + merchandiseTotal;
    let total = document.getElementById("total");
    total.textContent = "$" + finalTotal.toFixed(2);
        }
        calculateCart();
    }
});

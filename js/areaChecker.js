// ==========================
// AREA CHECKER - FUNCTIONAL
// ==========================

// Supported areas data structure
const supportedAreas = {
  "City of San Fernando": {
    barangays: [
      "Lingsat", "Dalumpinas", "Dalumpinas Este", "Bangcusay", "Carlatan", "Pagdaraoan", "Manna", "Biday", 
      "Mameltac", "Cabaraoan", "Tanqui", "Tanqui Lapug", "Santiago Sur", "Santiago Norte", "Dalangayan", "Langcuas",
      "Camansi", "Pias", "Ilocanos Norte", "Barangay III", "Ilocanos Sur", "Barangay IV", "Barangay 3", "Barangay 4", "Catbangen", "Barangay I",
      "Barangay 1", "Barangay II", "Barangay 2", "Sevilla", "North Forbes", "San Francisco", "San Agustin", "Poro", "Poro Point", "Canaoay", "Parian",
      "San Vicente", "Pagugpud", "Pagdalagan Norte", "Pagdalagan", "Namnama Village", "Namnama", "Rufina", "Rufina Subdivision", "Sevilla Norte",
      "Sevilla Heights", "Pagdalagan", "Pagdalagan Norte", "Bungro", "Pindangan", "Sevilla Sur"
    ],
    supported: true
  },
  "San Juan": {
    barangays: [
      "Taboc", "Ili Norte", "Talogotg", "Talugtog", "Ili Sur", "Lubing", "Panicsican", "Urbiztondo"
    ],
    supported: true
  },
  "Bauang": {
    barangays: [
      "Pugo", "Pagdalagan Sur", "Dili", "Dili Norte", "Baccuit", "Baccuit Norte", "Pottot", "Baccuit Sur",
      "Quinavite", "Central West", "Central East", "Acao", "Don Pablo Campos St.", "A. Luna St.", "Calumbaya", "Payocpoc",
      "Payocpoc Sur", "Bauang Hills", "Payocpoc Norte Oeste", "Bagbag", "Urayong"
    ],
    supported: true
  }
};

document.addEventListener('DOMContentLoaded', function() {
  const checkerForm = document.querySelector('.checker-form');
  const townSelect = checkerForm?.querySelector('select');
  const barangayInput = checkerForm?.querySelector('input[type="text"]');
  const checkerBtn = checkerForm?.querySelector('button');
  
  let resultDiv = document.querySelector('#checkerResult');
  let suggestionsDiv = document.querySelector('#suggestions');
  
  // Create result div if it doesn't exist
  if (!resultDiv) {
    resultDiv = document.createElement('div');
    resultDiv.id = 'checkerResult';
    checkerForm?.parentElement?.appendChild(resultDiv);
  }

  // Create wrapper for input and suggestions if needed
  let inputWrapper = barangayInput?.parentElement;
  if (inputWrapper && !inputWrapper.classList.contains('barangay-input-wrapper')) {
    const wrapper = document.createElement('div');
    wrapper.className = 'barangay-input-wrapper';
    inputWrapper.insertBefore(wrapper, barangayInput);
    wrapper.appendChild(barangayInput);
    inputWrapper = wrapper;
  }

  // Create suggestions div if it doesn't exist
  if (!suggestionsDiv) {
    suggestionsDiv = document.createElement('div');
    suggestionsDiv.id = 'suggestions';
    suggestionsDiv.className = 'suggestions-list';
    inputWrapper?.appendChild(suggestionsDiv);
  }

  // Populate town options
  if (townSelect) {
    const existingOptions = Array.from(townSelect.querySelectorAll('option'));
    const defaultOption = existingOptions[0];
    
    existingOptions.slice(1).forEach(opt => opt.remove());
    
    Object.keys(supportedAreas).forEach(town => {
      const option = document.createElement('option');
      option.value = town;
      option.textContent = town;
      townSelect.appendChild(option);
    });
  }

  // Clear result and barangay when town changes
  if (townSelect) {
    townSelect.addEventListener('change', function() {
      if (barangayInput) {
        barangayInput.value = '';
        barangayInput.focus();
      }
      if (resultDiv) resultDiv.innerHTML = '';
      if (suggestionsDiv) suggestionsDiv.innerHTML = '';
    });
  }

  // Autocomplete functionality
  if (barangayInput) {
    barangayInput.addEventListener('input', function() {
      const selectedTown = townSelect?.value;
      const inputValue = this.value.trim();

      if (!selectedTown || selectedTown === '') {
        suggestionsDiv.innerHTML = '';
        return;
      }

      if (inputValue.length === 0) {
        suggestionsDiv.innerHTML = '';
        return;
      }

      const townData = supportedAreas[selectedTown];
      if (!townData) {
        suggestionsDiv.innerHTML = '';
        return;
      }

      // Filter barangays based on input
      const filtered = townData.barangays.filter(barangay =>
        barangay.toLowerCase().startsWith(inputValue.toLowerCase())
      );

      // Show suggestions
      if (filtered.length > 0) {
        suggestionsDiv.innerHTML = '';
        filtered.forEach(barangay => {
          const suggestionItem = document.createElement('div');
          suggestionItem.className = 'suggestion-item';
          suggestionItem.textContent = barangay;
          
          suggestionItem.addEventListener('click', function() {
            barangayInput.value = barangay;
            suggestionsDiv.innerHTML = '';
            resultDiv.innerHTML = '';
          });

          suggestionItem.addEventListener('mouseover', function() {
            document.querySelectorAll('.suggestion-item').forEach(item => {
              item.classList.remove('active');
            });
            this.classList.add('active');
          });

          suggestionsDiv.appendChild(suggestionItem);
        });
      } else {
        suggestionsDiv.innerHTML = '<div class="suggestion-item no-results">No matches found</div>';
      }
    });

    // Close suggestions on blur
    barangayInput.addEventListener('blur', function() {
      setTimeout(() => {
        suggestionsDiv.innerHTML = '';
      }, 200); // Delay to allow click event to fire
    });

    // Keyboard navigation for suggestions
    barangayInput.addEventListener('keydown', function(e) {
      const suggestionItems = suggestionsDiv.querySelectorAll('.suggestion-item:not(.no-results)');
      let activeItem = suggestionsDiv.querySelector('.suggestion-item.active');

      if (e.key === 'ArrowDown') {
        e.preventDefault();
        if (!activeItem && suggestionItems.length > 0) {
          suggestionItems[0].classList.add('active');
        } else if (activeItem) {
          const nextItem = activeItem.nextElementSibling;
          if (nextItem && !nextItem.classList.contains('no-results')) {
            activeItem.classList.remove('active');
            nextItem.classList.add('active');
          }
        }
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        if (activeItem) {
          const prevItem = activeItem.previousElementSibling;
          if (prevItem && !prevItem.classList.contains('no-results')) {
            activeItem.classList.remove('active');
            prevItem.classList.add('active');
          } else {
            activeItem.classList.remove('active');
          }
        }
      } else if (e.key === 'Enter') {
        e.preventDefault();
        if (activeItem && !activeItem.classList.contains('no-results')) {
          barangayInput.value = activeItem.textContent;
          suggestionsDiv.innerHTML = '';
        } else {
          checkerBtn?.click();
        }
      }
    });
  }

  // Check area functionality
  if (checkerBtn) {
    checkerBtn.addEventListener('click', function(e) {
      e.preventDefault();
      
      const selectedTown = townSelect?.value;
      const barangayValue = barangayInput?.value.trim();

      // Validation
      if (!selectedTown || selectedTown === '') {
        showResult('Please select a town.', 'error');
        return;
      }

      if (!barangayValue) {
        showResult('Please enter a barangay/street name.', 'error');
        return;
      }

      // Check if barangay is supported
      const townData = supportedAreas[selectedTown];
      if (townData) {
        const isSupported = townData.barangays.some(b => 
          b.toLowerCase() === barangayValue.toLowerCase()
        );

        if (isSupported) {
          showResult(
            `<span style="font-weight: bold; color: #22c55e;">Good news!</span> LUDECO is currently avaiable in ${barangayValue}, ${selectedTown}.`,
            'success'
          );
        } else {
          showResult(
            `<span style="font-weight: bold; color: #ef4444;">Sorry</span>, LUDECO is not currently avaiable in ${barangayValue}, ${selectedTown}. Please check another location.`,
            'error'
          );
        }
      }
    });
  }

  // Show result function
  function showResult(message, type) {
    if (resultDiv) {
      resultDiv.innerHTML = `<p class="checker-${type}">${message}</p>`;
      resultDiv.style.display = 'block';
      resultDiv.style.marginTop = '15px';
    }
  }

  // Allow Enter key to trigger check
  if (barangayInput) {
    barangayInput.addEventListener('keypress', function(e) {
      if (e.key === 'Enter') {
        const activeSuggestion = suggestionsDiv.querySelector('.suggestion-item.active');
        if (!activeSuggestion) {
          e.preventDefault();
          checkerBtn?.click();
        }
      }
    });
  }
});
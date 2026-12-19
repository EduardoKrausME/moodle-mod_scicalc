<?php
// This file is part of Moodle - http://moodle.org/
//
// Moodle is free software: you can redistribute it and/or modify
// it under the terms of the GNU General Public License as published by
// the Free Software Foundation, either version 3 of the License, or
// (at your option) any later version.
//
// Moodle is distributed in the hope that it will be useful,
// but WITHOUT ANY WARRANTY; without even the implied warranty of
// MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
// GNU General Public License for more details.
//
// You should have received a copy of the GNU General Public License
// along with Moodle.  If not, see <http://www.gnu.org/licenses/>.

/**
 * scicalc.php
 *
 * @package   mod_scicalc
 * @copyright 2026 Eduardo Kraus {@link https://eduardokraus.com}
 * @license   http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

defined('MOODLE_INTERNAL') || die;

$string['algebra_conditional'] = 'Os resultados valem sob estas condições. Valores especiais dos parâmetros podem exigir uma resolução separada.';
$string['algebra_conditions'] = 'Condições';
$string['algebra_degenerate'] = 'Esta equação tem um caso especial de parâmetros. Substitua os valores conhecidos e tente novamente.';
$string['algebra_domain'] = 'A expressão está fora do domínio dos números reais suportado.';
$string['algebra_equation'] = 'Digite uma equação com exatamente um sinal de igualdade.';
$string['algebra_expression'] = 'Expressão ou equação';
$string['algebra_infinite'] = 'Infinitas soluções no domínio informado.';
$string['algebra_invalid'] = 'Expressão algébrica inválida. Verifique os operandos, operadores e parênteses.';
$string['algebra_limit'] = 'A expressão excede o limite de complexidade ou o limite numérico suportado.';
$string['algebra_mode'] = 'Modo';
$string['algebra_no_solution'] = 'Não há solução real.';
$string['algebra_result'] = 'Resultado';
$string['algebra_simplify'] = 'Simplificar e expandir';
$string['algebra_simplify_help'] = 'Digite um polinômio, por exemplo (x+2)^2 ou 2*x+3*x. Use * para multiplicação quando necessário.';
$string['algebra_solve'] = 'Resolver';
$string['algebra_solve_help'] = 'Digite uma equação, por exemplo F=m*a ou 2*x+6=20, e escolha a variável a isolar. Maiúsculas e minúsculas são distintas.';
$string['algebra_steps'] = 'Etapas';
$string['algebra_unsupported'] = 'Este tipo de expressão não é suportado pelo motor algébrico. Tente uma equação linear, uma equação quadrática numérica ou uma expressão polinomial.';
$string['algebra_variable'] = 'Escolha uma variável presente na equação.';
$string['algebra_variable_label'] = 'Variável a isolar';
$string['allowsimplify'] = 'Habilitar simplificação algébrica';
$string['allowsolve'] = 'Habilitar resolução de equações';
$string['calculator_angle_mode'] = 'Modo angular';
$string['calculator_display'] = 'Visor da calculadora';
$string['calculator_factorial'] = 'fatorial';
$string['calculator_help'] = 'Digite uma expressão e pressione Enter ou "=".<br>Suportado:';
$string['calculator_title'] = 'Calculadora';
$string['clear_history'] = 'Limpar histórico';
$string['error_arity_mismatch'] = 'Quantidade de argumentos inválida.';
$string['error_factorial_overflow'] = 'Fatorial excedeu o limite numérico.';
$string['error_generic'] = 'Erro ao avaliar a expressão.';
$string['error_invalid_expression'] = 'Não consegui calcular porque a conta está escrita em um formato que a calculadora não reconhece (verifique parênteses, sinais e nomes como <code>sin</code>/<code>sqrt</code>).';
$string['error_invalid_factorial'] = 'Fatorial inválido.';
$string['error_invalid_number'] = 'Número inválido.';
$string['error_invalid_token_flow'] = 'Fluxo de tokens inválido.';
$string['error_mismatched_parentheses'] = 'Parênteses não correspondentes.';
$string['error_misplaced_comma'] = 'Vírgula em posição inválida.';
$string['error_negative_factorial'] = 'Não é possível calcular fatorial de número negativo.';
$string['error_non_finite_result'] = 'O resultado dessa conta deu infinito ou não é um número (NaN). Verifique se você não está dividindo por zero ou usando algo como raiz de número negativo.';
$string['error_non_integer_factorial'] = 'O fatorial só é definido para inteiros.';
$string['error_stack_underflow'] = 'Faltou um número ou um argumento. Ex: <code>+2</code>, <code>2*</code>, <code>2 + ( )</code>, <code>2 +</code>, <code>sin()</code> sem valor, <code>pow(2)</code> sem o argumento 2.';
$string['error_unclosed_function_call'] = 'Chamada de função não finalizada.';
$string['error_unexpected_token'] = 'Token inesperado.';
$string['error_unknown_identifier'] = 'Identificador desconhecido.';
$string['error_unknown_token'] = 'Token desconhecido.';
$string['error_unsupported_function'] = 'Função não suportada.';
$string['error_unsupported_operator'] = 'Operador não suportado.';
$string['error_zero_argument_function_call'] = 'Chamada de função sem argumentos.';
$string['history_title'] = 'Histórico';
$string['intro'] = 'Descrição';
$string['invalid_expression'] = 'Expressão inválida';
$string['modulename'] = 'Calculadora Científica';
$string['modulenameplural'] = 'Calculadoras Científicas';
$string['pluginadministration'] = 'Administração da Calculadora Científica';
$string['pluginname'] = 'Calculadora Científica';
$string['privacy:metadata'] = 'A atividade Calculadora Científica não armazena dados pessoais no servidor Moodle. O histórico de cálculos permanece no navegador.';
$string['scicalc:addinstance'] = 'Adicionar uma nova Calculadora Científica';
$string['scicalc:view'] = 'Ver Calculadora Científica';
$string['showsteps'] = 'Mostrar etapas algébricas';
